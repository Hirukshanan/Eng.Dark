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
            self.assertTrue(ranker.reserve("192.0.2.1", 4, now, 1000))
        self.assertFalse(ranker.reserve("192.0.2.1", 4, now + 1, 1000))
        ranker.init()
        self.assertTrue(ranker.reserve("192.0.2.2", 4, now, 1000))
        self.assertFalse(ranker.reserve("192.0.2.2", 4, now + 61, 1000))
        self.assertTrue(ranker.reserve("192.0.2.2", 4, now + 86400, 1000))

    def test_atomic(self):
        with ThreadPoolExecutor(4) as pool:
            results = list(pool.map(lambda i: ranker.reserve(f"192.0.2.{i}", 1, 5000, 1000), range(1, 5)))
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
            with closing(ranker.connect()) as db:
                charges = db.execute("SELECT tokens FROM token_attempts ORDER BY id").fetchall()
            self.assertEqual(charges, [(len(ranker.build_request(self.plan, self.body["facts"])[0]) + 512,)] * 3)

    def test_verification_metrics_do_not_emit_payload(self):
        result = {"choices": [{"finish_reason": "stop", "message": {"content": json.dumps(self.output)}}],
                  "usage": {"prompt_tokens": 410, "completion_tokens": 32,
                            "completion_tokens_details": {"reasoning_tokens": 12}}}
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
                                        "ranking_validated", "prompt_tokens", "completion_tokens",
                                        "completion_budget", "estimated_prompt_tokens", "charged_tokens",
                                        "reasoning_tokens", "finish_reason"})
        self.assertEqual(metrics["prompt_tokens"], 410)
        self.assertEqual(metrics["completion_tokens"], 32)
        self.assertEqual(metrics["reasoning_tokens"], 12)
        self.assertEqual(metrics["completion_budget"], 256)
        self.assertEqual(metrics["finish_reason"], "stop")
        self.assertEqual(metrics["charged_tokens"], 442)
        with closing(ranker.connect()) as db:
            self.assertEqual(db.execute("SELECT tokens FROM token_attempts").fetchone()[0], 442)
        self.assertTrue(metrics["ranking_validated"])
        self.assertTrue(metrics["synthetic"])

    def test_token_windows_reconcile_without_refunding_attempts(self):
        with patch.dict(os.environ, {"DARKX_TOKENS_PER_MINUTE": "4000", "DARKX_TOKENS_PER_DAY": "5000"}):
            first = ranker.reserve("192.0.2.1", 50, 5000, 3000)
            self.assertTrue(first)
            self.assertFalse(ranker.reserve("192.0.2.2", 50, 5000, 1500))
            self.assertIsNone(ranker.reconcile(first, {"prompt_tokens": 700}))
            self.assertFalse(ranker.reserve("192.0.2.2", 50, 5000, 1500))
            self.assertEqual(ranker.reconcile(first, {"prompt_tokens": 600, "completion_tokens": 400}), 1000)
            self.assertTrue(ranker.reserve("192.0.2.2", 50, 5000, 2500))
            ranker.init()
            self.assertFalse(ranker.reserve("192.0.2.3", 50, 5059, 600))
            self.assertTrue(ranker.reserve("192.0.2.3", 50, 5060, 1500))
            self.assertFalse(ranker.reserve("192.0.2.3", 50, 5121, 1))
            with closing(ranker.connect()) as db:
                self.assertEqual(db.execute("SELECT attempts FROM daily").fetchone()[0], 3)
            self.assertTrue(ranker.reserve("192.0.2.3", 50, 86401, 4000))

    def test_older_attempt_ledger_remains_charged_after_migration(self):
        with closing(ranker.connect()) as db, db:
            db.execute("INSERT INTO daily VALUES (0, 1)")
            db.execute("INSERT INTO clients VALUES (?, 5000)", (b"legacy",))
        ranker.init()
        self.assertFalse(ranker.reserve("192.0.2.1", 50, 5001, 1000))
        with patch.dict(os.environ, {"DARKX_TOKENS_PER_DAY": "12500"}):
            self.assertFalse(ranker.reserve("192.0.2.1", 50, 5060, 1000))
            self.assertTrue(ranker.reserve("192.0.2.1", 50, 86401, 1000))

    def test_general_contract_and_truncation(self):
        body = {"client": "192.0.2.1", "messages": [{"role": "user", "content": "Explain binary search in C++."}],
                "scope": "general", "catalog": "", "tool_result": None}
        code = "A sorted range.\n\n" + chr(96) * 3 + "cpp\nint main() {}\n" + chr(96) * 3
        response = {"usage": {"prompt_tokens": 300, "completion_tokens": 50},
                    "choices": [{"finish_reason": "stop", "message": {"role": "assistant", "content": code}}]}
        with patch("ranker.request_provider") as provider:
            ranker.chat(body, "synthetic", 50, True)
        payload = json.loads(provider.call_args.args[0])
        self.assertEqual(provider.call_args.kwargs["stage"], 1)
        self.assertEqual(provider.call_args.kwargs["budget"], 1536)
        self.assertEqual(payload["max_completion_tokens"], 1536)
        self.assertFalse({"tools", "tool_choice", "parallel_tool_calls", "response_format", "reasoning_format"} & payload.keys())
        for tokens in (900, 1536):
            response["usage"]["completion_tokens"] = tokens
            self.assertEqual(ranker.parse_chat(response, True, "general", 1)["answer"]["markdown"], code)
        response["usage"]["completion_tokens"] = 1537
        self.assertEqual(ranker.parse_chat(response, True, "general", 1)["failure"], "invalid_response_envelope")
        response["usage"]["completion_tokens"] = 1536
        response["choices"][0]["finish_reason"] = "length"
        self.assertEqual(ranker.parse_chat(response, True, "general", 1)["failure"], "truncated_completion")
        response["choices"][0].update(finish_reason="stop", message={"role": "assistant", "content": None})
        self.assertEqual(ranker.parse_chat(response, True, "general", 1)["failure"], "empty_model_content")

    def test_tool_result_has_only_one_matching_call_id(self):
        body = {"client": "192.0.2.1", "messages": [{"role": "user", "content": "Who made Demo?"}],
                "scope": "portfolio", "catalog": "demo",
                "tool_result": {"id": "approved_call", "ids": ["demo"], "facts": [{"id": 0, "text": "Public fact."}]}}
        with patch("ranker.request_provider") as provider:
            ranker.chat(body, "synthetic", 50, True)
            messages = json.loads(provider.call_args.args[0])["messages"]
            self.assertEqual(provider.call_args.kwargs["stage"], 2)
            self.assertEqual(messages[-2]["tool_calls"][0]["id"], messages[-1]["tool_call_id"])
            self.assertIsNone(messages[-2]["content"])
            provider.reset_mock()
            body["tool_result"]["tool_call_id"] = "different_call"
            self.assertEqual(ranker.chat(body, "synthetic", 50, True)["status"], "unavailable")
            provider.assert_not_called()

    def test_chat_budgets_are_server_controlled_by_scope_and_leg(self):
        body = {"client": "192.0.2.1", "messages": [{"role": "user", "content": "Who made this?"}],
                "catalog": "demo", "tool_result": None}
        tool = {"id": "call", "ids": ["demo"], "facts": []}
        for scope, result, expected in (("portfolio", None, 768), ("portfolio", tool, 768),
                                         ("mixed", None, 768), ("mixed", tool, 1536)):
            with patch("ranker.request_provider") as provider:
                ranker.chat({**body, "scope": scope, "tool_result": result}, "synthetic", 50, True)
                self.assertEqual(json.loads(provider.call_args.args[0])["max_completion_tokens"], expected)
                self.assertEqual(provider.call_args.kwargs["budget"], expected)
            if result:
                response = {"usage": {"prompt_tokens": 200, "completion_tokens": 1000},
                            "choices": [{"finish_reason": "stop", "message": {"content": '{"scope":"portfolio","facts":[0]}'}}]}
                parsed = ranker.parse_chat(response, True, scope, 2)
                self.assertEqual(parsed["status"], "mock" if scope == "mixed" else "unavailable")

    def test_status_diagnostics_drop_raw_provider_body(self):
        import io
        from contextlib import redirect_stdout
        with patch("ranker.http.client.HTTPConnection") as connection, patch.dict("os.environ", {"DARKX_VERIFY_METRICS": "1"}):
            response = connection.return_value.getresponse.return_value
            output = io.StringIO()
            with redirect_stdout(output):
                response.status = 400
                response.read.return_value = b'{"error":{"code":"tool_use_failed","failed_generation":"DO_NOT_LOG"}}'
                ranker.request_provider(b"{}", "synthetic", 50, True, "192.0.2.1", lambda _: None, 1, 1)
                response.status = 504
                response.getheader.return_value = "gateway_upstream_response_timeout"
                ranker.request_provider(b"{}", "synthetic", 50, True, "192.0.2.1", lambda _: None, 1, 2)
            lines = [json.loads(line) for line in output.getvalue().splitlines()]
            self.assertEqual([line["failure"] for line in lines], ["provider_tool_validation", "gateway_upstream_response_timeout"])
            self.assertEqual([line["stage"] for line in lines], [1, 2])
            self.assertNotIn("DO_NOT_LOG", output.getvalue())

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
