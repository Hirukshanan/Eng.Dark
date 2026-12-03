"""Synthetic HTTP fixture for the explicitly isolated test profile."""
import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

class Mock(BaseHTTPRequestHandler):
    def log_message(self, *_args):
        pass

    def do_POST(self):
        if self.path != "/openai/v1/chat/completions":
            return self.send_error(404)
        raw = self.rfile.read(int(self.headers["Content-Length"]))
        payload = json.loads(raw)
        if self.headers.get("Authorization") != "Bearer synthetic-test-key":
            return self.send_error(401)
        if payload.get("tools"):
            return self.chat_fixture(payload)
        context = json.loads(payload["messages"][1]["content"])
        assert set(context) == {"intent", "property", "type", "entities", "conclusion", "limitations", "facts"}
        assert payload["model"] == "openai/gpt-oss-120b"
        assert payload["max_completion_tokens"] == 256 and not payload.get("tools")
        assert payload["reasoning_effort"] == "low" and payload["include_reasoning"] is False
        assert payload["response_format"]["type"] == "json_schema"
        assert payload["response_format"]["json_schema"]["strict"] is False
        assert len(raw) <= 1244 and b"VISITOR_SENTINEL" not in raw
        ids = [i for i in map(int, context["facts"]) if i not in context["limitations"]][:10]
        assert ids and set(context["limitations"]) <= set(map(int, context["facts"]))
        plan = {"conclusion": context["conclusion"], "ids": ids, "order": ids[::-1], "limitations": context["limitations"]}
        self.reply({"content": json.dumps(plan)}, "stop")

    def chat_fixture(self, payload):
        assert payload["model"] == "openai/gpt-oss-120b" and payload["max_completion_tokens"] == 768
        assert payload["tools"][0]["function"]["name"] == "portfolio_evidence"
        messages = payload["messages"]
        assert messages[0]["role"] == "system"
        if messages[-1]["role"] == "tool":
            assert payload["tool_choice"] == "none"
            assert messages[-1]["tool_call_id"] == messages[-2]["tool_calls"][0]["id"]
            facts = json.loads(messages[-1]["content"])
            selected = next(row["id"] for row in facts if "solo project" in row["text"])
            self.reply({"content": json.dumps({"scope": "portfolio", "facts": [selected]})}, "stop")
        elif "Veyra" in messages[-1]["content"]:
            assert payload["tool_choice"] == "auto"
            self.reply({"tool_calls": [{"id": "call_synthetic", "type": "function", "function": {
                "name": "portfolio_evidence", "arguments": '{"ids":["veil-of-veyra"]}'
            }}]}, "tool_calls")
        elif messages[-1]["content"] == "I am learning data structures.":
            self.reply({"content": json.dumps({"scope": "general",
                "markdown": "Which structure should we start with?"})}, "stop")
        else:
            assert messages[-1]["content"] == "Explain a stack with Python, please."
            assert messages[1:3] == [{"role": "user", "content": "I am learning data structures."},
                                      {"role": "assistant", "content": "Which structure should we start with?"}]
            self.reply({"content": json.dumps({"scope": "general",
                "markdown": "A **stack** is last in, first out.\n\n```python\nstack = [1, 2]\nstack.pop()\n```"})}, "stop")

    def reply(self, message, reason):
        data = json.dumps({"choices": [{"finish_reason": reason,
            "message": message}],
            "usage": {"prompt_tokens": 400, "completion_tokens": 40}}).encode()
        self.send_response(200)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

ThreadingHTTPServer(("0.0.0.0", 8080), Mock).serve_forever()
