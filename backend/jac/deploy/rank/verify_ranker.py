from contextlib import closing, redirect_stdout
from io import StringIO
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from concurrent.futures import ThreadPoolExecutor
import unittest
from unittest.mock import MagicMock, patch
import ranker

class RankerTests(unittest.TestCase):
    def setUp(self):
        self.temp = TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.addCleanup(patch.stopall)
        patch.object(ranker, "DB", str(Path(self.temp.name) / "quota.sqlite")).start()
        ranker.init()
        self.body = {"intent": "overview", "client": "192.0.2.1",
                     "facts": ["Individual contribution.", "Scope: Prototype only."]}

    def test_budget_and_restart(self):
        now = 5001
        for _ in range(3):
            self.assertTrue(ranker.reserve("192.0.2.1", 4, now))
        self.assertFalse(ranker.reserve("192.0.2.1", 4, now + 1))
        ranker.init()
        self.assertTrue(ranker.reserve("192.0.2.2", 4, now))
        self.assertFalse(ranker.reserve("192.0.2.2", 4, now + 61))
        self.assertTrue(ranker.reserve("192.0.2.2", 4, now + 86400))

    def test_atomic(self):
        with ThreadPoolExecutor(4) as pool:
            results = list(pool.map(lambda i: ranker.reserve(f"192.0.2.{i}", 1, 5000), range(1, 5)))
        self.assertEqual(sum(results), 1)

    def test_invalid_output_and_input_budget(self):
        data, visible = ranker.build_request("overview", self.body["facts"] + [
            "Contact a@example.invalid", "https://example.invalid", "語" * 800,
        ])
        self.assertEqual(list(visible), [0,1])
        self.assertLessEqual(len(data), 1244)
        payload = json.loads(data)
        self.assertEqual(payload["model"], "openai/gpt-oss-120b")
        self.assertEqual(payload["reasoning_effort"], "low")
        self.assertEqual(payload["max_completion_tokens"], 256)
        self.assertEqual(payload["response_format"]["type"], "json_schema")
        self.assertIs(payload["response_format"]["json_schema"]["strict"], False)
        self.assertFalse(payload["include_reasoning"])
        self.assertNotIn("tools", payload)
        result = {"choices": [{"finish_reason": "stop", "message": {"content": ""}}],
                  "usage": {"prompt_tokens": 800, "completion_tokens": 112}}
        for output in [{"ids":[9]}, {"ids":[0,0]}, {"ids":[True]}, {"ids":[0],"text":"invented"}]:
            result["choices"][0]["message"]["content"] = json.dumps(output)
            self.assertIsNone(ranker.read_ranking(result, visible))
        result["choices"][0]["message"]["content"] = '{"ids":[1]}'
        self.assertEqual(ranker.read_ranking(result, visible), [1])
        result["usage"]["completion_tokens"] = 257
        self.assertIsNone(ranker.read_ranking(result, visible))

    def test_provider_failures_count_and_limit(self):
        with patch("ranker.http.client.HTTPConnection") as client, patch("ranker.time", return_value=5000):
            resp = MagicMock(status=401)
            client.return_value.getresponse.return_value = resp
            self.assertEqual(ranker.rank(self.body, "synthetic", 50, True)["status"], "unavailable")
            client.return_value.getresponse.side_effect = TimeoutError
            self.assertEqual(ranker.rank(self.body, "synthetic", 50, True)["status"], "unavailable")
            client.return_value.getresponse.side_effect = None
            resp.status = 429
            resp.getheader.return_value = "75"
            self.assertEqual(ranker.rank(self.body, "synthetic", 50, True)["status"], "limited")
            self.assertEqual(ranker.rank({**self.body, "client": "192.0.2.2"}, "synthetic", 50, True)["status"], "limited")
            with closing(ranker.connect()) as db:
                self.assertEqual(db.execute("SELECT attempts FROM daily").fetchone()[0], 3)
                self.assertEqual(db.execute("SELECT resume_at FROM settings").fetchone()[0], 5075)
            self.assertEqual(client.call_count, 3)

    def test_verification_metrics_do_not_emit_payload(self):
        result = {"choices": [{"finish_reason": "stop", "message": {"content": '{"ids":[1]}'}}],
                  "usage": {"prompt_tokens": 410, "completion_tokens": 32}}
        stdout = StringIO()
        with patch.dict(os.environ, {"DARKX_VERIFY_METRICS": "1"}), redirect_stdout(stdout):
            with patch("ranker.http.client.HTTPConnection") as client:
                response = client.return_value.getresponse.return_value
                response.status = 200
                response.read.return_value = json.dumps(result).encode()
                self.assertEqual(ranker.rank(self.body, "synthetic", 5, True),
                                 {"status": "mock", "ids": [1]})
        metrics = json.loads(stdout.getvalue())
        self.assertEqual(set(metrics), {"event", "synthetic", "elapsed_ms", "http_status",
                                        "ranking_validated", "prompt_tokens", "completion_tokens"})
        self.assertEqual(metrics["prompt_tokens"], 410)
        self.assertEqual(metrics["completion_tokens"], 32)
        self.assertTrue(metrics["ranking_validated"])
        self.assertTrue(metrics["synthetic"])

    def test_disabled_configuration_and_busy(self):
        with patch.dict(os.environ, {"DARKX_MODEL": "groq/openai/gpt-oss-120b", "DARKX_TEST_PROVIDER": "1"}, clear=True):
            self.assertEqual(ranker.config(), ("synthetic-test-key", 50, True))
        with patch.dict(os.environ, {"DARKX_MODEL": "openai/gpt-oss-120b", "DARKX_TEST_PROVIDER": "1"}, clear=True):
            self.assertFalse(ranker.config()[0])
        with patch.dict(os.environ, {"DARKX_MODEL":"invalid"}, clear=True):
            self.assertFalse(ranker.config()[0])
        with patch.dict(os.environ, {"DARKX_MODEL":"groq/openai/gpt-oss-120b"}, clear=True), patch.object(Path, "read_text", side_effect=FileNotFoundError):
            self.assertFalse(ranker.config()[0])
        self.assertEqual(ranker.rank(self.body, "", 1, False)["status"], "unavailable")
        with ranker.PROVIDER_SLOT:
            self.assertEqual(ranker.rank(self.body, "synthetic", 1, True)["status"], "limited")

if __name__ == "__main__":
    unittest.main()
