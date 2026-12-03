"""Consented model conversation with a single read-only Jac tool round."""
import http.client
import json
import os
import re
from contextlib import closing
from pathlib import Path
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
RULES = {name: re.compile(pattern, re.I) for name, pattern in json.loads(
    Path(__file__).with_name("darkx_routing.json").read_text(encoding="utf-8")).items()}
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
        if response.status != 200:
            return {}
        raw = response.read(65537)
        return json.loads(raw) if len(raw) <= 65536 else {}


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
    contribution_sources = {}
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
            project_source = "project:" + project["id"]
            add(f"{name} in {project['name']} — {row['classification']}.", [project_source])
            project_context = get_context("project", project["id"])
            for item in project_context.get("contributions", []):
                contribution_sources.setdefault(item["contribution"]["id"], []).append(project_source)
            for line in project.get("limitations", []):
                if re.search(r"deploy|publication|production|end.to.end", line, re.I):
                    add(project["name"] + " — " + line, [project_source], required=True)
    for row in result.get("contributions", [])[:8]:
        contribution = row["contribution"]
        add(f"{contribution['classification']} — {contribution['name']}. {contribution['description']}",
            [*contribution_sources.get(contribution.get("id"), []), *(link["id"] for link in row["evidence"][:3])])
    return facts


def _mentions_portfolio(text, entities):
    if RULES['owner'].search(text):
        return True
    return any(re.search(r"\b" + re.escape(item["name"]) + r"\b", text, re.I)
               for item in entities.values() if item["kind"] == "project")


def route(question, history, entities):
    named = _mentions_portfolio(question, entities)
    if RULES["hypothetical"].search(question) and not RULES["mixed"].search(question):
        return "general"
    if named:
        return "mixed" if RULES["educational"].search(question) and RULES["mixed"].search(question) else "portfolio"
    if (RULES["reference"].search(question)
            and any(_mentions_portfolio(turn["content"], entities) for turn in history)):
        return "portfolio"
    return "general"


def portfolio_only(question, records, revision):
    if not (RULES["educational"].search(question) or RULES["hypothetical"].search(question)):
        return None
    entities = {item["id"]: item for item in records}
    scope = route(question, [], entities)
    if scope == "mixed" or scope == "general" and not RULES["reference"].search(question) or RULES["hypothetical"].search(question) and scope == "general":
        return _fallback(scope, "unavailable", revision)
    return None


def _diagnose(category, stage, started):
    if os.getenv("DARKX_VERIFY_METRICS") == "1":
        print(json.dumps({"event": "darkx_agent_failure", "category": category, "stage": stage,
                          "elapsed_ms": round((monotonic() - started) * 1000)}), flush=True)


def _markdown_valid(text, entities, maximum=8000):
    if (not isinstance(text, str) or not 0 < len(text.strip()) <= maximum
            or SENSITIVE.search(text) or _mentions_portfolio(text, entities) or RULES["ungrounded"].search(text)):
        return False
    fence = None
    for line in text.splitlines():
        marker = re.match(r"^\s{0,3}(\x60{3,}|~{3,})(.*)$", line)
        if marker:
            if fence is None:
                fence = marker[1]
            elif marker[1].startswith(fence) and not marker[2].strip():
                fence = None
    return fence is None


def _fallback(scope, status, revision, facts=()):
    if scope == "portfolio":
        return {"agent_status": status}
    answer = "I couldn’t complete that AI response. Portfolio Mode is still available, but full conversational answers are temporarily unavailable."
    if scope == "mixed":
        answer = "I couldn’t complete the general explanation. Any verified portfolio evidence I could retrieve is listed below." if facts else (
            "I couldn’t complete the general explanation or verify the portfolio part of that question.")
    if status == "truncated":
        answer = "The AI reached its response limit before finishing. The incomplete answer was discarded."
        if facts:
            answer += " Verified portfolio evidence is listed below."
    sources = list(dict.fromkeys(source for _, links, _ in facts for source in links))[:28]
    return {"revision": revision, "mode": "graph", "agent_status": status, "format": "markdown",
            "answer_kind": "fallback",
            "answer": "\n\n".join([answer, *("**Scope** " + text if required else text for text, _, required in facts)]),
            "projects": [], "topics": [], "suggestions": [], "sourceIds": sources}


def respond(question, history, client, revision, records, profile, get_context, provider=None):
    if not valid_history(history) or SENSITIVE.search(question):
        return None
    if provider is not None:
        return _turn(question, history, client, revision, records, profile, get_context, provider)
    entities = {item["id"]: item for item in records if item["kind"] in {"project", "skill", "category"}}
    scope = route(question, history, entities)
    if os.getenv("DARKX_LLM_ENABLED") != "1" or not client:
        return _fallback(scope, "unavailable", revision)
    if not TURN_SLOT.acquire(blocking=False):
        return _fallback(scope, "busy", revision)
    try:
        started = monotonic()
        deadline = started + TURN_SECONDS

        def bounded(body):
            remaining = deadline - monotonic()
            if remaining <= 0.1:
                return {"failure": "agent_deadline_exceeded"}
            return _provider(body, min(remaining, 6.2))

        result = _turn(question, history, client, revision, records, profile, get_context, bounded)
        if monotonic() > deadline:
            _diagnose("agent_deadline_exceeded", 0, started)
            return _fallback(scope, "unavailable", revision)
        return result if result and "mode" in result else _fallback(
            scope, result.get("agent_status", "unavailable") if result else "unavailable", revision)
    finally:
        TURN_SLOT.release()


def _turn(question, history, client, revision, records, profile, get_context, provider):
    # A sensitive earlier turn is never forwarded. Drop history as a whole to keep complete pairs.
    history = history if not any(SENSITIVE.search(turn["content"]) for turn in history) else []
    try:
        window = max(0, min(2, int(os.getenv("DARKX_CHAT_HISTORY_PAIRS", "2"))))
    except ValueError:
        window = 2
    history = history[-window * 2:] if window else []
    entities = {item["id"]: item for item in records if item["kind"] in {"project", "skill", "category"}}
    entities["profile"] = {"id": "profile", "name": "Public profile", "kind": "profile"}
    scope = route(question, history, entities)
    body = {
        "messages": [*history, {"role": "user", "content": question}],
        "catalog": ", ".join(entities) if scope != "general" else "",
        "client": client, "tool_result": None, "scope": scope,
    }
    started, stage = monotonic(), 1
    partial = []

    def fail(category):
        _diagnose(category, stage, started)
        return _fallback(scope, "unavailable", revision, partial) if scope == "mixed" and partial else None

    try:
        first = provider(body)
        status = first.get("status")
        if status == "limited":
            _diagnose("quota_exhausted", stage, started)
            return _fallback(scope, "limited", revision) if scope == "mixed" else {"agent_status": "limited"}
        if status not in {"mock", "chat"}:
            if first.get("failure") == "truncated_completion":
                _diagnose("truncated_completion", stage, started)
                return _fallback(scope, "truncated", revision)
            category = "agent_deadline_exceeded" if first.get("failure") == "agent_deadline_exceeded" else "provider_failure"
            return fail(category)
        call = first.get("call")
        facts, ids = [], []
        if call is not None:
            if scope == "general":
                return fail("unexpected_tool")
            ids = call["ids"]
            if (set(call) != {"id", "ids"} or not isinstance(ids, list) or not 1 <= len(ids) <= 2
                    or len(set(ids)) != len(ids) or not all(id in entities for id in ids)
                    or not re.fullmatch(r"[a-zA-Z0-9_-]{1,80}", call["id"])):
                return fail("invalid_tool_arguments")
            for id in ids:
                facts.extend(_public_facts(entities[id], get_context, profile))
            if not facts:
                return fail("missing_required_evidence")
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
            # A partial mixed answer uses only attributable graph facts, never model prose.
            owned = [fact for fact in facts if fact[0].startswith(("Personally implemented —", "Practically applied —"))]
            partial = [*owned[:2], *(fact for fact in facts if fact[2])] if owned else []
            stage = 2
            second = provider({**body, "tool_result": {**call, "facts": public_facts}})
            if second.get("status") != status or second.get("call") is not None:
                if second.get("failure") == "truncated_completion":
                    _diagnose("truncated_completion", stage, started)
                    return _fallback(scope, "truncated", revision, partial)
                reason = ("quota_exhausted" if second.get("status") == "limited" else
                          "unexpected_tool" if second.get("call") else
                          "agent_deadline_exceeded" if second.get("failure") == "agent_deadline_exceeded" else "provider_failure")
                fail(reason)
                fallback_status = "limited" if reason == "quota_exhausted" else "unavailable"
                return _fallback(scope, fallback_status, revision, partial)
            content = second.get("answer")
        else:
            content = first.get("answer")
        if not isinstance(content, dict):
            return fail("invalid_answer_type")
        sources = []
        answer_kind = "general"
        if (call is not None and set(content) in ({"scope", "facts"}, {"scope", "facts", "background"})
                and content["scope"] == "portfolio"):
            selected = content["facts"]
            if selected == []:
                return fail("missing_required_evidence")
            if (not isinstance(selected, list) or not 1 <= len(selected) <= 6
                    or any(type(i) is not int or i not in provided_ids for i in selected)
                    or len(set(selected)) != len(selected)):
                return fail("invalid_citation")
            named_projects = {id for id, entity in entities.items() if entity["kind"] == "project"
                              and re.search(r"\b" + re.escape(entity["name"]) + r"\b", question, re.I)}
            selected_sources = {source for i in selected for source in facts[i][1]}
            if any("project:" + id not in selected_sources for id in named_projects):
                return fail("missing_required_evidence")
            if scope == "mixed" and re.search(r"\b(?:use[sd]?|build|built|implement\w*|contribut\w*)\b", question, re.I):
                attributed = any(facts[i][0].startswith(("Personally implemented —", "Practically applied —"))
                                 and any(source.startswith("project:") for source in facts[i][1]) for i in selected)
                if not attributed:
                    return fail("missing_required_evidence")
            answer_kind = "mixed" if scope == "mixed" else "portfolio"
            chosen = list(dict.fromkeys([*selected, *(i for i, fact in enumerate(facts) if fact[2])]))
            answer = "\n\n".join(("**Scope** " if facts[i][2] else "") + facts[i][0] for i in chosen)
            sources = list(dict.fromkeys(link for i in chosen for link in facts[i][1]))[:28]
            background = content.get("background")
            if scope == "mixed" and not background:
                fail("missing_general_background")
                return _fallback(scope, "unavailable", revision, partial)
            if "background" in content:
                if not _markdown_valid(background, entities, 4000):
                    return fail("unsupported_portfolio_claim")
                answer = background + "\n\n### Verified portfolio evidence\n\n" + answer
        elif call is None and scope == "general" and set(content) == {"scope", "markdown"} and content["scope"] == "general":
            answer = content["markdown"]
            if not _markdown_valid(answer, entities):
                return fail("unsupported_portfolio_claim")
        elif call is None and scope != "general" and content in ({"scope": "clarification"}, {"scope": "unsupported"}):
            answer_kind = content["scope"]
            answer = ("Which portfolio project or skill do you mean?" if answer_kind == "clarification"
                      else "The published portfolio does not establish that.")
        else:
            return fail("invalid_answer_type")
        projects = [id for id in ids if entities[id]["kind"] == "project"]
        return {"revision": revision, "mode": "ai" if status == "chat" else "graph",
                "ai_status": None if status == "chat" else "mock", "format": "markdown", "answer_kind": answer_kind,
                "answer": answer, "sourceIds": sources, "projects": projects,
                "topics": [id for id in ids if id != "profile"],
                "suggestions": ["What are the limitations of " + entities[id]["name"] + "?" for id in projects]}
    except TimeoutError:
        return fail("provider_socket_timeout")
    except (OSError, ValueError, TypeError, KeyError, AttributeError, http.client.HTTPException):
        return fail("invalid_response_envelope")
