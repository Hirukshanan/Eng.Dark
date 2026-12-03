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
        self.plan = {"intent": "contribution", "property": "attribution", "type": "boolean",
                     "entities": ["demo"], "conclusion": "yes", "limitations": [1]}
        self.body = {"plan": self.plan, "client": "192.0.2.1", "facts": [
            {"text": "Individual contribution.", "sources": ["project:demo", "evidence-1"]},
            {"text": "Scope: Prototype only.", "sources": ["project:demo"]},
        ]}
        self.output = {"conclusion": "yes", "ids": [0], "order": [0], "limitations": [1]}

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
        data, visible = ranker.build_request(self.plan, self.body["facts"] + [
            {"text": "Contact a@example.invalid", "sources": ["contact"]},
            {"text": "https://example.invalid", "sources": ["contact"]},
            {"text": "語" * 800, "sources": ["contact"]},
        ])
        self.assertEqual(set(visible), {0, 1})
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
        for invalid in [{"ids": [9]}, {"ids": [0, 0]}, {"ids": [True]}, {"text": "invented"},
                        {"conclusion": "no"}, {"limitations": []}, {"order": [1]}]:
            result["choices"][0]["message"]["content"] = json.dumps({**self.output, **invalid})
            self.assertIsNone(ranker.read_plan(result, visible, self.plan))
        result["choices"][0]["message"]["content"] = json.dumps(self.output)
        self.assertEqual(ranker.read_plan(result, visible, self.plan), self.output)
        result["usage"]["completion_tokens"] = 257
        self.assertIsNone(ranker.read_plan(result, visible, self.plan))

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
        result = {"choices": [{"finish_reason": "stop", "message": {"content": json.dumps(self.output)}}],
                  "usage": {"prompt_tokens": 410, "completion_tokens": 32}}
        stdout = StringIO()
        with patch.dict(os.environ, {"DARKX_VERIFY_METRICS": "1"}), redirect_stdout(stdout):
            with patch("ranker.http.client.HTTPConnection") as client:
                response = client.return_value.getresponse.return_value
                response.status = 200
                response.read.return_value = json.dumps(result).encode()
                self.assertEqual(ranker.rank(self.body, "synthetic", 5, True),
                                 {"status": "mock", "plan": self.output})
        metrics = json.loads(stdout.getvalue())
        self.assertEqual(set(metrics), {"event", "synthetic", "elapsed_ms", "http_status",
                                        "ranking_validated", "prompt_tokens", "completion_tokens"})
        self.assertEqual(metrics["prompt_tokens"], 410)
        self.assertEqual(metrics["completion_tokens"], 32)
        self.assertTrue(metrics["ranking_validated"])
        self.assertTrue(metrics["synthetic"])

    def test_chat_tool_envelope_rejects_unapproved_operations(self):
        action = {"id": "tool_1", "type": "function", "function": {
            "name": "portfolio_evidence", "arguments": '{"ids":["demo"]}'}}
        response = {"usage": {"prompt_tokens": 300, "completion_tokens": 50},
                    "choices": [{"finish_reason": "tool_calls", "message": {"tool_calls": [action]}}]}
        self.assertEqual(ranker.parse_chat(response, True)["call"]["ids"], ["demo"])
        for name in ("shell", "write_graph", "fetch_url", "read_file"):
            action["function"]["name"] = name
            self.assertIsNone(ranker.parse_chat(response, True))
        action["function"]["name"] = "portfolio_evidence"
        for args in ('{"ids":["https://example.invalid/"]}', '{"ids":["a","b","c"]}', '{"ids":["demo"],"url":"file:///private"}'):
            action["function"]["arguments"] = args
            self.assertIsNone(ranker.parse_chat(response, True))
        response["choices"][0]["message"]["tool_calls"] = [action, action]
        self.assertIsNone(ranker.parse_chat(response, True))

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
