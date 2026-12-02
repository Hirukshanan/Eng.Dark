"""Verify a real Jac traversal and its published snapshot revision."""
import json
from pathlib import Path
from urllib.request import Request, urlopen

try:
    snapshot = json.loads(Path("/app/public/skill-network.json").read_text(encoding="utf-8"))
    request = Request(
        "http://127.0.0.1:4242/function/get_skill_details",
        data=b'{"id":"ocr"}',
        headers={"Content-Type": "application/json"},
    )
    with urlopen(request, timeout=3) as response:
        result = json.load(response)["data"]["result"]
    healthy = (
        result["revision"] == snapshot["revision"]
        and result["focus"]["id"] == "ocr"
        and any(row["project"]["id"] == "warrio" for row in result["projects"])
        and any(row["evidence"] for row in result["contributions"])
    )
except (OSError, ValueError, KeyError, TypeError):
    healthy = False

raise SystemExit(0 if healthy else 1)
