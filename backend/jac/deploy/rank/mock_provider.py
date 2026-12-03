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
        if payload.get("max_completion_tokens") in {768, 1536}:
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
        assert payload["model"] == "openai/gpt-oss-120b"
        assert payload["reasoning_effort"] == "low"
        assert payload["include_reasoning"] is False and "response_format" not in payload
        assert "parallel_tool_calls" not in payload and "reasoning_format" not in payload
        messages = payload["messages"]
        assert messages[0]["role"] == "system"
        question = next(message["content"] for message in reversed(messages) if message["role"] == "user")
        if messages[-1]["role"] == "tool":
            assert payload["max_completion_tokens"] == (1536 if "Docker" in question else 768)
            assert payload["tool_choice"] == "none"
            assert messages[-2]["content"] is None
            assert messages[-1]["tool_call_id"] == messages[-2]["tool_calls"][0]["id"] == "call_synthetic"
            if "timeout" in question:
                return self.send_error(504)
            if "empty result" in question:
                return self.reply({"role": "assistant", "content": None}, "stop")
            facts = json.loads(messages[-1]["content"])
            if "Docker" in question:
                selected = next(row["id"] for row in facts if row["text"].startswith("Personally implemented —"))
                answer = {"scope": "portfolio", "facts": [selected],
                          "background": "Docker packages software and its dependencies into images that run as containers."}
            else:
                selected = next(row["id"] for row in facts if "solo project" in row["text"])
                answer = {"scope": "portfolio", "facts": [selected]}
            self.reply({"role": "assistant", "content": json.dumps(answer)}, "stop")
        elif "tools" in payload:
            assert payload["max_completion_tokens"] == 768
            assert payload["tool_choice"] == "auto"
            assert payload["tools"][0]["function"]["name"] == "portfolio_evidence"
            if "invalid tool" in question:
                data = b'{"error":{"code":"tool_use_failed","failed_generation":"PRIVATE_FIXTURE_SENTINEL"}}'
                self.send_response(400)
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)
                return
            ids = ["docker"] if "Docker" in question else ["veil-of-veyra"]
            self.reply({"role": "assistant", "content": None, "tool_calls": [{
                "id": "call_synthetic", "type": "function", "function": {
                    "name": "portfolio_evidence", "arguments": json.dumps({"ids": ids})
                },
            }]}, "tool_calls")
        else:
            assert payload["max_completion_tokens"] == 1536
            assert "tool_choice" not in payload and "Public entity IDs:" not in messages[0]["content"]
            if "truncated fixture" in question.lower():
                return self.reply({"role": "assistant", "content": "Incomplete code:\n\n" + chr(96) * 3 + "cpp"},
                                  "length", completion=1536, reasoning=1000)
            if question == "I am learning data structures.":
                content = "Which structure should we start with?"
            elif question == "Explain a stack with Python, please.":
                assert messages[1:3] == [{"role": "user", "content": "I am learning data structures."},
                                          {"role": "assistant", "content": "Which structure should we start with?"}]
                content = "A **stack** is last in, first out.\n\n" + chr(96) * 3 + "python\nstack = [1, 2]\nstack.pop()\n" + chr(96) * 3
            elif "binary search" in question.lower():
                content = ("Binary search halves the range in a **sorted** vector.\n\n" + chr(96) * 3
                           + "cpp\n#include <algorithm>\n#include <vector>\nint main() {\n"
                           + "    const std::vector<int> sorted{1, 3, 5};\n"
                           + "    return std::binary_search(sorted.begin(), sorted.end(), 3) ? 0 : 1;\n}\n" + chr(96) * 3)
            else:
                content = "A sorted range lets each comparison eliminate one half of the remaining values."
            code_example = "binary search" in question.lower()
            self.reply({"role": "assistant", "content": content}, "stop",
                       completion=1536 if code_example else 40, reasoning=1100 if code_example else None)

    def reply(self, message, reason, completion=40, reasoning=None):
        usage = {"prompt_tokens": 400, "completion_tokens": completion}
        if reasoning is not None:
            usage["completion_tokens_details"] = {"reasoning_tokens": reasoning}
        data = json.dumps({"choices": [{"finish_reason": reason, "message": message}], "usage": usage}).encode()
        self.send_response(200)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

ThreadingHTTPServer(("0.0.0.0", 8080), Mock).serve_forever()
