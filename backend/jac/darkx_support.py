"""Pure response formatting, deterministic matching and local request budgets for DarkX."""
import http.client
import json
from contextlib import closing
import os
import re
from collections import deque
from pathlib import Path
from contextlib import contextmanager
from threading import BoundedSemaphore, Lock
from time import monotonic

from darkx_query import interpret, project_answer

CONVERSATION = json.loads(Path(__file__).with_name("darkx_conversation.json").read_text(encoding="utf-8"))
UNSUPPORTED = CONVERSATION["replies"]["unsupported"]["answer"]


def setting(name, default, low, high):
    try:
        return min(high, max(low, int(os.environ.get(name, default))))
    except ValueError:
        return default


class Budget:
    def __init__(self, limit, parallel):
        self.limit = limit
        self.active = BoundedSemaphore(parallel)
        self.calls = deque()
        self.lock = Lock()

    @contextmanager
    def lease(self):
        if not self.active.acquire(blocking=False):
            yield False
            return
        try:
            now = monotonic()
            with self.lock:
                while self.calls and now - self.calls[0] >= 60:
                    self.calls.popleft()
                allowed = len(self.calls) < self.limit
                if allowed:
                    self.calls.append(now)
            yield allowed
        finally:
            self.active.release()


_request_budget = Budget(setting("DARKX_REQUESTS_PER_MINUTE", 120, 1, 1000), setting("DARKX_CONCURRENCY", 8, 1, 32))
_provider_budget = Budget(setting("DARKX_AI_REQUESTS_PER_MINUTE", 6, 1, 60), 2)


def _normalize(value):
    return " ".join(re.findall(r"c\+\+|c#|[^\W_]+", value.lower()))


def _local(kind, revision, concept=None):
    projects = [concept["project"]] if concept else []
    return {
        "revision": revision, "mode": "local", "kind": kind, "ai_status": None,
        "answer": concept["answer"] if concept else CONVERSATION["replies"][kind]["answer"],
        "projects": projects, "sourceIds": ["project:" + id for id in projects],
        "suggestions": [concept["suggestion"]] if concept else [],
        "topics": projects,
    }


def _conversation(question, revision):
    q = _normalize(question)
    if re.search(CONVERSATION["restricted"], q):
        return q, _local("unsupported", revision)
    for text in (q, re.sub(CONVERSATION["greetingPrefix"], "", q).strip()):
        for kind, reply in CONVERSATION["replies"].items():
            if reply.get("pattern") and re.fullmatch(reply["pattern"], text):
                return q, _local(kind, revision)
        q = text
    if re.search(CONVERSATION["unsupportedClaims"], q):
        return q, _local("unsupported", revision)
    definition = re.sub(CONVERSATION["definitionPrefix"], "", q)
    if definition != q:
        for concept in CONVERSATION["concepts"]:
            if re.fullmatch(concept["pattern"], definition):
                return q, _local("concept", revision, concept)
    if re.search(CONVERSATION["unrelated"], q):
        return q, _local("unrelated", revision)
    return q, None


def _contains(text, phrase):
    return bool(phrase) and f" {phrase} " in f" {text} "


def _intent(q):
    if re.search(r"\b(cv|resume|résumé|contact|reach|interests?|interested)\b|(?:developer|your|find).*(?:github profile|github$)", q):
        return "cv" if re.search(r"\b(cv|resume|résumé)\b", q) else "interests" if "interest" in q else "contact"
    if re.search(r"\b(internships?|availability|available|open to work)\b", q):
        return "availability"
    if re.search(r"\b(education|degree|university|academic background)\b", q):
        return "education"
    if re.search(r"\b(solo|individually|solo projects)\b", q) and ("projects" in q or "which" in q):
        return "solo"
    if re.search(r"\b(limitations?|pending|unverified|missing|deploy\w*|hardware verification|physical)\b", q):
        return "limitations"
    if re.search(r"\b(tests?|testing|validated|verification)\b", q):
        return "testing"
    if re.search(r"\b(architecture|stack|technologies|how|process|works)\b", q):
        return "architecture"
    if re.search(r"\b(main|strongest|top|technical) skills\b", q):
        return "skills"
    return "overview"


def _rank_topics(q, context, records, aliases, contribution_owners):
    fallback = _intent(q)
    query = interpret(q, context, records, aliases, fallback)
    intent = query["intent"]
    if query["ambiguous"] or intent in {"professional", "availability", "education", "cv", "contact", "interests"}:
        return {"intent": intent, "topics": [], "keywords": [], "query": query}
    if query["projects"]:
        return {"intent": intent, "topics": [{"kind": "project", "id": id} for id in query["projects"]],
                "keywords": [], "query": query}
    projects, skills, categories, matches = [], [], [], []
    index = {row["id"]: row for row in records}
    keywords = [token for token in q.split() if len(token) > 3 and token not in
                {"what", "which", "does", "about", "your", "developer", "used", "projects", "project", "there",
                 "their", "skills", "explain", "show", "role", "evidence", "portfolio", "with", "from",
                 "help", "implemented", "contribution", "contributions", "describe", "work"}]
    if intent == "solo":
        projects = [row for row in records if row["kind"] == "project" and row.get("ownership") == "solo"]
    else:
        for row in records:
            kind = row["kind"]
            if kind == "contribution":
                # Prefer an exact contribution title or at least two useful matching terms.
                words = set(_normalize(row["description"]).split())
                score = len(words.intersection(keywords))
                if _contains(q, _normalize(row["name"])) or score >= 2:
                    matches.append((score, row))
                continue
            names = [_normalize(row["name"]), *map(_normalize, aliases.get(row["id"], []))]
            if not any(_contains(q, name) for name in names):
                continue
            if kind == "project": projects.append(row)
            if kind == "skill": skills.append(row)
            if kind == "category": categories.append(row)
        if not (projects or skills or categories) and matches:
            for _, row in sorted(matches, key=lambda pair: -pair[0])[:2]:
                owner = index.get(contribution_owners.get(row["id"]))
                if owner and owner not in projects:
                    projects.append(owner)
        if not (projects or skills or categories) and re.search(CONVERSATION["followUp"], q):
            for id in context:
                row = index.get(id)
                if row:
                    {"project": projects, "skill": skills, "category": categories}.get(row["kind"], []).append(row)
    if projects:
        for skill in skills:
            keywords.extend(_normalize(skill['name']).split())
    elif 'android' in q.split() and any(row['id'] == 'ocr' for row in skills):
        skills = [row for row in skills if row['id'] == 'ocr']
    chosen = projects[:4] if projects else skills[:2] if skills else categories[:2]
    claim = re.search(CONVERSATION["featureClaim"], q) if projects else None
    return {"intent": intent, "topics": [{"kind": row["kind"], "id": row["id"]} for row in chosen], "keywords": keywords,
            "claim": claim[1] if claim else "", "query": query,
            "empty": "unsupported" if chosen or re.search(CONVERSATION["portfolioSignals"], q)
            or (context and re.search(CONVERSATION["followUp"], q)) else "unrelated"}


def _format_answer(plan, contexts, profile):
    intent, keywords = plan["intent"], set(plan["keywords"])
    claim = plan.get("claim", "")
    facts, projects, suggestions = [], {}, []

    def add(text, sources=()):
        if text and not any(row["text"] == text for row in facts):
            facts.append({"text": text, "sources": list(dict.fromkeys(sources))})

    def project(item):
        projects[item["id"]] = item

    if intent == "education":
        add(f"The public profile describes the developer as a {profile['role']} at {profile['university']}, pursuing a {profile['degree']}.", ["profile"])
    elif intent == "cv":
        add("The CV is available on the Contact page." if profile["cvAvailable"] else "The CV has not been published yet.", ["contact"])
    elif intent == "interests":
        add("Engineering interests include " + ", ".join(profile["interests"]) + ".", ["contact"])
    elif intent == "contact":
        add("Professional contact channels are listed on the Contact page. The public GitHub profile is " + profile["github"] + ".", ["contact"])
    elif intent == "availability":
        add(profile["availability"], ["contact"])
    elif intent == "skills" and not contexts:
        add("The skill network groups published project evidence under programming languages, frontend, backend, networking, mobile development, DevOps, digital systems, game development and graph programming.", ["skills"])
        suggestions.extend(["Which projects demonstrate backend development?", "What mobile development experience is demonstrated?"])
    for context in contexts:
        focus = context.get("focus")
        if not focus:
            linked = [row for row in context.get("nodes", []) if row["kind"] == "project"][:6]
            if linked:
                for item in linked:
                    project(item)
                add("Published project evidence: " + ", ".join(item["name"] for item in linked) + ".", ["project:" + item["id"] for item in linked])
                suggestions.extend("What did the developer build in " + item["name"] + "?" for item in linked[:2])
            continue
        if focus["kind"] == "project":
            project(focus)
            name = focus["name"]
            source = "project:" + focus["id"]
            if intent == "solo":
                add(name + " is listed as a solo project.", [source])
                continue
            overview = focus.get("overview") or focus["description"]
            role = " Role: " + focus["role"] + "." if focus.get("role") else ""
            add(f"{name}: {overview}{role}", [source])
            if intent == "architecture" or claim:
                add(focus.get("architecture"), [source])
                if focus.get("technologies"):
                    add("Technologies: " + ", ".join(focus["technologies"][:10]) + ".", [source])
            if intent == "testing" and focus.get("verification"):
                add(focus["verification"], [source])
            for i, line in enumerate(focus.get("limitations", [])):
                if i == 0 or (intent == "limitations" and i < 4) or _contains(_normalize(line), claim):
                    add("Scope: " + line, [source])
            for feature in focus.get("features", [])[:2] if focus["id"] == "veil-of-veyra" else []:
                add(feature["title"] + ": " + feature["description"], [source])
            suggestions.extend(
                ["What did the developer build in " + name + "?"] if intent == "limitations"
                else ["What are the limitations of " + name + "?", "What technologies does " + name + " use?"]
            )
        else:
            for assoc in context.get("projects", []):
                project(assoc["project"])
            note = focus["description"]
            if focus.get("classification"):
                note += " Classification: " + focus["classification"] + "."
            if not context.get("projects"):
                note += " No project evidence is currently published for this skill."
            add(focus["name"] + ": " + note, ["skill:" + focus["id"]])
            if context.get("projects"):
                add("Project evidence: " + "; ".join(f'{entry["project"]["name"]} ({entry["classification"]})' for entry in context["projects"]) + ".", ["project:" + entry["project"]["id"] for entry in context["projects"]])
                suggestions.append("What did the developer build in " + context["projects"][0]["project"]["name"] + "?")
        rows = context.get("contributions", [])
        ranked = sorted(rows, key=lambda row: -len(keywords.intersection(_normalize(row["contribution"]["name"] + " " + row["contribution"]["description"]).split())))
        selected = ranked[:4 if len(contexts) == 1 else 2]
        if len(contexts) == 1 and not any(row["contribution"]["classification"] == "Team technology" for row in selected):
            team = next((row for row in ranked if row["contribution"]["classification"] == "Team technology"), None)
            if team:
                selected = [*selected[:3], team]
        for row in selected:
            item = row["contribution"]
            label = {"Personally implemented": "Implemented by the developer", "Team technology": "Team work", "Practically applied": "Applied in the project"}.get(item["classification"], item["classification"])
            add(f'{label} — {item["name"]}: {item["description"]}', [source["id"] for source in row["evidence"]])
    return facts[:16], list(projects)[:6], list(dict.fromkeys(suggestions))[:3]


def _public_query(query):
    return {key: query[key] for key in ("intent", "property", "type", "subject", "projects", "technologies", "contextual", "ambiguous")}


def _specific_answer(plan, contexts, profile):
    query = plan["query"]
    intent = query["intent"]
    projects = query["projects"]
    found = [context for context in contexts if context.get("focus", {}).get("id") in projects]
    direct, facts, suggestions = [], [], []
    conclusion = "statement"
    if query["ambiguous"]:
        text = "Which projects would you like to compare?" if intent == "comparison" else "Which portfolio project are you asking about?"
        direct = [{"text": text, "sources": []}]
        projects, conclusion = [], "clarify"
    elif intent == "professional":
        interest = next((item for item in profile["interests"] if _contains(query["claim"], _normalize(item))
                         or item == "Cybersecurity" and re.search(r"\bsoc analyst\b", query["claim"])), "")
        text = "The published portfolio does not establish professional " + (interest.lower() + " " if interest else "") + "experience."
        if interest:
            text += " " + interest + " is listed as an engineering interest."
        direct = [{"text": text, "sources": ["profile", "contact"]}]
        projects, conclusion = [], "unknown"
    elif intent == "solo":
        direct = [{"text": "Solo projects: " + ", ".join(row["focus"]["name"] for row in found) + ".",
                   "sources": ["project:" + id for id in projects]}]
    elif found:
        for context in found:
            answer, support, result = project_answer(query, context, profile)
            direct.append(answer)
            facts.extend(support)
            title = context["focus"]["name"]
            suggestions.extend(["What did the developer build in " + title + "?" if intent == "limitations"
                                else "What are the limitations of " + title + "?",
                                "What technologies does " + title + " use?"])
        conclusion = result if len(direct) == 1 else "statement"
    else:
        return None
    return direct, facts, projects, suggestions[:3], conclusion


def _configured_provider(client):
    if os.environ.get("DARKX_LLM_ENABLED") != "1" or not client:
        return None

    def choose(plan, facts):
        refs = [{"text": row["text"].split(": ", 1)[0] if " — " in row["text"] else row["text"],
                 "sources": row["sources"][:3]} for row in facts]
        payload = json.dumps({"plan": plan, "facts": refs, "client": client})
        with closing(http.client.HTTPConnection("ranker", 8090, timeout=3.0)) as conn:
            conn.request("POST", "/rank", payload, {"Content-Type": "application/json"})
            response = conn.getresponse()
            if response.status != 200:
                return {"status": "unavailable"}
            return json.loads(response.read(1024))

    return choose

def _valid_answer_plan(candidate, expected, size):
    if (not isinstance(candidate, dict) or set(candidate) != {"conclusion", "ids", "order", "limitations"}
            or candidate["conclusion"] != expected["conclusion"]):
        return False
    ids, order, limits = (candidate[key] for key in ("ids", "order", "limitations"))
    if any(not isinstance(values, list) or any(type(i) is not int or not 0 <= i < size for i in values)
           or len(set(values)) != len(values) for values in (ids, order, limits)):
        return False
    required = set(expected["limitations"])
    return 1 <= len(ids) <= 10 and set(order) == set(ids) and set(limits) == required and not required.intersection(ids)


def _response(plan, contexts, profile, revision, allow_ai, provider=None, client=""):
    query = plan.get("query")
    specific = _specific_answer(plan, contexts, profile) if query else None
    if specific:
        direct, facts, projects, suggestions, conclusion = specific
    else:
        facts, projects, suggestions = _format_answer(plan, contexts, profile)
        direct, conclusion = facts[:1], "statement"
        facts = facts[1:]
    if not direct:
        return _local(plan.get("empty", "unsupported"), revision)
    if conclusion == "unknown" and query and query["intent"] == "technology" and not any(
            _contains(query["claim"], _normalize(value))
            for context in contexts for value in context.get("focus", {}).get("technologies", [])):
        result = _local("unsupported", revision)
        return {**result, "query": _public_query(query), "conclusion": conclusion}
    provider = provider if provider is not None else (_configured_provider(client) if allow_ai else None)
    mode = "graph"
    explanation = None
    ai_status = "unavailable" if allow_ai and facts and conclusion not in {"unknown", "clarify"} else None
    if ai_status and provider is not None:
        limitations = [i for i, row in enumerate(facts) if row["text"].startswith("Scope: ")]
        public_plan = {"intent": plan["intent"], "property": query["property"] if query else plan["intent"],
                       "type": query["type"] if query else "explanation",
                       "entities": list(dict.fromkeys([*projects, *(query["technologies"] if query else [])])),
                       "conclusion": conclusion, "limitations": limitations}
        with _provider_budget.lease() as allowed:
            if allowed:
                try:
                    # No visitor question, conversation or URL is passed to the provider.
                    response = provider(public_plan, facts)
                    status = response.get("status")
                    candidate = response.get("plan", {})
                    if status == "limited":
                        ai_status = "limited"
                    if status in {"planned", "mock"} and _valid_answer_plan(candidate, public_plan, len(facts)):
                        order = candidate["order"]
                        explanation = facts[order[0]]["text"]
                        facts = [facts[i] for i in [*order, *(j for j in range(len(facts)) if j not in order)]]
                        mode = "ai" if status == "planned" else "graph"
                        ai_status = None if status == "planned" else "mock"
                except Exception:
                    pass
            else:
                ai_status = "limited"
    return {
        "revision": revision, "answer": "\n\n".join(row["text"] for row in [*direct, *facts]),
        **({"query": _public_query(query), "conclusion": conclusion,
            "direct": [row["text"] for row in direct]} if query else {}),
        "mode": mode, "ai_status": ai_status, "explanation": explanation, "projects": projects, "sourceIds": list(dict.fromkeys(id for row in [*direct, *facts] for id in row["sources"]))[:28],
        "suggestions": suggestions, "topics": ([] if conclusion == "clarify" else [row["id"] for row in plan["topics"]]),
    }
