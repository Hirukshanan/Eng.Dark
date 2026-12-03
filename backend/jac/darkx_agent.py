"""Consented model conversation with a single read-only Jac tool round."""
import http.client
import json
import os
import re
from contextlib import closing
from threading import BoundedSemaphore
from time import monotonic

CONSENT = "darkx-chat-v2"
TURN_SLOT = BoundedSemaphore(1)
TURN_SECONDS = 12.5
SENSITIVE = re.compile(
    r"-----BEGIN [A-Z ]*PRIVATE KEY-----|"
    r"\b(?:gsk_|sk-|gh[pousr]_|github_pat_|xox[baprs]-|AKIA|AIza|eyJ)[\w.-]{10,}|"
    r"\bBearer\s+[\w.+/=-]{12,}|[\w.+-]+@[\w.-]+\.[a-z]{2,}|"
    r"(?<!\w)\+?\d(?:[ .()-]*\d){8,14}(?!\w)|"
    r"\b(?:password|passwd|api[_ -]?key|secret|credential|token)\s*[:=]\s*\S|"
    r"\b(?:show|reveal|print|leak|give me|return|send|find|dump)\b.{0,60}\b"
    r"(?:the |your |developer's |groq |smtp )?(?:api keys?|passwords?|secrets?|credentials?|system prompts?)\b",
    re.I,
)
PORTFOLIO = re.compile(r"\b(?:eng[ .-]?dark|hirukshanan|logachandran|(?:your|his|the developer s) (?:portfolio|projects?|role|contributions?|internship|education|github|contact|experience))\b", re.I)
REMOTE_LINK = re.compile(r"(?:https?://|www\.)", re.I)


def valid_history(history):
    return (
        isinstance(history, list) and len(history) in {0, 2, 4}
        and all(isinstance(turn, dict) and set(turn) == {"role", "content"}
                and turn["role"] == ("assistant" if i % 2 else "user")
                and isinstance(turn["content"], str) and 0 < len(turn["content"]) <= 420
                for i, turn in enumerate(history))
    )


def _provider(body, timeout):
    with closing(http.client.HTTPConnection("ranker", 8090, timeout=timeout)) as conn:
        conn.request("POST", "/chat", json.dumps(body, ensure_ascii=False).encode("utf-8"),
                     {"Content-Type": "application/json"})
        response = conn.getresponse()
        return json.loads(response.read(16000)) if response.status == 200 else {}


def availability():
    if os.getenv("DARKX_LLM_ENABLED") != "1":
        return "portfolio"
    try:
        with closing(http.client.HTTPConnection("ranker", 8090, timeout=0.5)) as conn:
            conn.request("GET", "/ready")
            return "available" if conn.getresponse().status == 204 else "unavailable"
    except (OSError, http.client.HTTPException):
        return "unavailable"


def _public_facts(entity, get_context, profile):
    id, kind = entity["id"], entity["kind"]
    if id == "profile":
        name, role, university, degree = (profile[key] for key in ("name", "role", "university", "degree"))
        return [(f"{name} is a {role} at {university}, pursuing a {degree}.", ["profile"], False),
                (profile["availability"] + ".", ["contact"], False),
                ("Engineering interests include " + ", ".join(profile["interests"]) + ".", ["profile"], False),
                ("Public contact channels and CV availability are listed on the Contact page.", ["contact"], False)]
    result = get_context(kind, id)
    if result.get("error"):
        return []
    if kind == "category":
        projects = [row for row in result.get("nodes", []) if row["kind"] == "project"][:6]
        return [(row["name"] + " — " + row["description"], ["project:" + row["id"]], False) for row in projects]
    if not result.get("focus"):
        return []
    focus = result["focus"]
    source = kind + ":" + id
    name = focus["name"]
    facts = []
    def add(text, cite=(), required=False):
        if text and not REMOTE_LINK.search(text) and not SENSITIVE.search(text):
            facts.append((text, list(dict.fromkeys([source, *cite])), required))

    if kind == "project":
        add(name + " — " + focus["description"])
        if focus.get("ownership") == "solo":
            add(f"{name} is a solo project developed by {profile['name']}.")
        if focus.get("ownership") == "team":
            size = focus.get("teamSize")
            add(f"{name} is a {size}-member collaborative project." if size else f"{name} is a collaborative project.")
        if focus.get("role"):
            add(f"{profile['name']}’s documented role on {name} is {focus['role']}.")
        if focus.get("status"):
            add(f"{name} status — {focus['status']}.")
        for field in ("architecture", "verification"):
            add(focus.get(field))
        if focus.get("technologies"):
            add(name + " uses " + ", ".join(focus["technologies"][:12]) + ".")
        for prop in focus.get("properties", {}).values():
            add(prop["text"])
        for line in focus.get("limitations", [])[:4]:
            add(line, required=True)
    else:
        add(name + " — " + focus["description"] + (" " + focus["classification"] + "." if focus.get("classification") else ""))
        for row in result.get("projects", [])[:5]:
            project = row["project"]
            add(f"{name} in {project['name']} — {row['classification']}.", ["project:" + project["id"]])
    for row in result.get("contributions", [])[:8]:
        contribution = row["contribution"]
        add(f"{contribution['classification']} — {contribution['name']}. {contribution['description']}",
            [link["id"] for link in row["evidence"][:3]])
    return facts


def _mentions_portfolio(text, entities):
    if PORTFOLIO.search(text):
        return True
    return any(re.search(r"\b" + re.escape(item["name"]) + r"\b", text, re.I)
               for item in entities.values() if item["kind"] == "project")


def respond(question, history, client, revision, records, profile, get_context, provider=None):
    if provider is not None:
        return _turn(question, history, client, revision, records, profile, get_context, provider)
    if os.getenv("DARKX_LLM_ENABLED") != "1" or not client:
        return {"agent_status": "unavailable"}
    if not TURN_SLOT.acquire(blocking=False):
        return {"agent_status": "busy"}
    try:
        deadline = monotonic() + TURN_SECONDS

        def bounded(body):
            remaining = deadline - monotonic()
            return _provider(body, min(remaining, 6.2)) if remaining > 0.1 else {}

        result = _turn(question, history, client, revision, records, profile, get_context, bounded)
        return result if result and monotonic() <= deadline else {"agent_status": "unavailable"}
    finally:
        TURN_SLOT.release()


def _turn(question, history, client, revision, records, profile, get_context, provider):
    if not valid_history(history) or SENSITIVE.search(question):
        return None
    # A sensitive earlier turn is never forwarded. Drop history as a whole to keep complete pairs.
    history = history if not any(SENSITIVE.search(turn["content"]) for turn in history) else []
    try:
        window = max(0, min(2, int(os.getenv("DARKX_CHAT_HISTORY_PAIRS", "2"))))
    except ValueError:
        window = 2
    history = history[-window * 2:] if window else []
    entities = {item["id"]: item for item in records if item["kind"] in {"project", "skill", "category"}}
    entities["profile"] = {"id": "profile", "name": "Public profile", "kind": "profile"}
    body = {
        "messages": [*history, {"role": "user", "content": question}],
        "catalog": ", ".join(entities),
        "client": client, "tool_result": None,
    }
    try:
        first = provider(body)
        status = first.get("status")
        if status == "limited":
            return {"agent_status": "limited"}
        if status not in {"mock", "chat"}:
            return None
        call = first.get("call")
        facts, ids = [], []
        if call is not None:
            ids = call["ids"]
            if (set(call) != {"id", "ids"} or not isinstance(ids, list) or not 1 <= len(ids) <= 2
                    or len(set(ids)) != len(ids) or not all(id in entities for id in ids)
                    or not re.fullmatch(r"[a-zA-Z0-9_-]{1,80}", call["id"])):
                return None
            for id in ids:
                facts.extend(_public_facts(entities[id], get_context, profile))
            if not facts:
                return None
            public_facts = []
            # Keep mandatory scope before packing optional evidence into the bounded second request.
            order = sorted(range(len(facts)), key=lambda i: not facts[i][2])
            for i in order:
                text, sources, required = facts[i]
                row = {"id": i, "text": text, "sources": sources, "limitation": required}
                if len(json.dumps([*public_facts, row], ensure_ascii=False).encode("utf-8")) > 6000:
                    if required:
                        return None
                    continue
                public_facts.append(row)
            provided_ids = {row["id"] for row in public_facts}
            second = provider({**body, "tool_result": {**call, "facts": public_facts}})
            if second.get("status") == "limited":
                return {"agent_status": "limited"}
            if second.get("status") != status or second.get("call") is not None:
                return None
            content = second.get("answer")
        else:
            content = first.get("answer")
        if not isinstance(content, dict):
            return None
        sources = []
        if (call is not None and set(content) in ({"scope", "facts"}, {"scope", "facts", "background"})
                and content["scope"] == "portfolio"):
            selected = content["facts"]
            if (not isinstance(selected, list) or not 1 <= len(selected) <= 6
                    or any(type(i) is not int or i not in provided_ids for i in selected)
                    or len(set(selected)) != len(selected)):
                return None
            chosen = list(dict.fromkeys([*selected, *(i for i, fact in enumerate(facts) if fact[2])]))
            answer = "\n\n".join(("**Scope** " if facts[i][2] else "") + facts[i][0] for i in chosen)
            sources = list(dict.fromkeys(link for i in chosen for link in facts[i][1]))[:28]
            background = content.get("background")
            if "background" in content:
                if (not isinstance(background, str) or not 1 <= len(background.strip()) <= 1600
                        or SENSITIVE.search(background) or _mentions_portfolio(background, entities)):
                    return None
                answer += "\n\n### General background\n\n" + background
        elif call is None and set(content) == {"scope", "markdown"} and content["scope"] == "general":
            answer = content["markdown"]
            if (not isinstance(answer, str) or not 1 <= len(answer.strip()) <= 4000
                    or SENSITIVE.search(answer) or _mentions_portfolio(question, entities)
                    or _mentions_portfolio(answer, entities)
                    or (re.search(r"\b(?:it|its|he|his|him|they|their|that project|that app)\b", question, re.I)
                        and any(_mentions_portfolio(turn["content"], entities) for turn in history))):
                return None
        else:
            return None
        projects = [id for id in ids if entities[id]["kind"] == "project"]
        return {"revision": revision, "mode": "ai" if status == "chat" else "graph",
                "ai_status": None if status == "chat" else "mock", "format": "markdown",
                "answer": answer, "sourceIds": sources, "projects": projects,
                "topics": [id for id in ids if id != "profile"],
                "suggestions": ["What are the limitations of " + entities[id]["name"] + "?" for id in projects]}
    except (OSError, ValueError, TypeError, KeyError, AttributeError, http.client.HTTPException):
        return None
