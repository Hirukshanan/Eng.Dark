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
        context = json.loads(payload["messages"][1]["content"])
        assert set(context) == {"intent", "facts"}
        assert payload["model"] == "openai/gpt-oss-120b"
        assert payload["max_completion_tokens"] == 256 and not payload.get("tools")
        assert payload["reasoning_effort"] == "low" and payload["include_reasoning"] is False
        assert payload["response_format"]["type"] == "json_schema"
        assert payload["response_format"]["json_schema"]["strict"] is False
        assert len(raw) <= 1244 and b"VISITOR_SENTINEL" not in raw
        ids = list(map(int, context["facts"]))[::-1]
        data = json.dumps({"choices": [{"finish_reason": "stop",
            "message": {"content": json.dumps({"ids": ids[:10]})}}],
            "usage": {"prompt_tokens": 400, "completion_tokens": 40}}).encode()
        self.send_response(200)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

ThreadingHTTPServer(("0.0.0.0", 8080), Mock).serve_forever()
