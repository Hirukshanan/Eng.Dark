"""Deterministic question interpretation and evidence-specific answers."""
import json
import re
from pathlib import Path

SPEC = json.loads(Path(__file__).with_name("darkx_intents.json").read_text(encoding="utf-8"))
RULES = {key: re.compile(value) for key, value in SPEC.items() if isinstance(value, str)}
INTENTS = [(intent, re.compile(pattern)) for intent, pattern in SPEC["details"]]
PROPERTIES = [(key, re.compile(pattern)) for key, pattern in SPEC["propertyAliases"].items()]
UNKNOWN = "The published evidence does not establish that."
LABELS = {"Personally implemented": "Implemented by the developer",
          "Team technology": "Team work", "Practically applied": "Applied in the project"}


def normalize(value):
    return " ".join(re.findall(r"c\+\+|c#|[^\W_]+", value.lower()))


def contains(text, phrase):
    return bool(phrase) and f" {phrase} " in f" {text} "


def distance_one(a, b):
    if abs(len(a) - len(b)) > 1:
        return False
    if len(a) == len(b):
        differences = [i for i in range(len(a)) if a[i] != b[i]]
        return len(differences) == 1 or (len(differences) == 2 and
                differences[1] == differences[0] + 1 and
                a[differences[0]] == b[differences[1]] and a[differences[1]] == b[differences[0]])
    short, long = sorted([a, b], key=len)
    return any(short == long[:i] + long[i + 1:] for i in range(len(long)))


def interpret(q, context, records, aliases, fallback):
    q = " ".join(SPEC["spelling"].get(word, word) for word in q.split())
    projects = [row for row in records if row["kind"] == "project"]
    skills = [row for row in records if row["kind"] == "skill"]
    matches = lambda row: any(contains(q, normalize(name)) for name in [row["name"], *aliases.get(row["id"], [])])
    explicit = [row["id"] for row in projects if matches(row)]
    technology = [row["id"] for row in skills if matches(row)]
    skill_scope = bool(technology or any(row["kind"] == "category" and matches(row) for row in records))
    # Single-edit correction is limited to project names with a second strong signal.
    if not explicit and (RULES["owner"].search(q) or re.search(r"\b(?:project|game|app|compare|about)\b", q)):
        words = q.split()
        fuzzy = []
        for row in projects:
            parts = normalize(row["name"]).split()
            for i in range(len(words) - len(parts) + 1):
                pairs = list(zip(words[i:i + len(parts)], parts))
                different = [(a, b) for a, b in pairs if a != b]
                if len(different) == 1:
                    a, b = different[0]
                    if min(len(a), len(b)) >= 5 and a[0] == b[0] and distance_one(a, b):
                        fuzzy.append(row["id"])
        if len(set(fuzzy)) == 1:
            explicit = [fuzzy[0]]
    property_id = next((key for key, pattern in PROPERTIES if pattern.search(q)), "")
    specialist = next((name for name, pattern in INTENTS if pattern.search(q)), "")
    boolean = bool(RULES["boolean"].search(q))
    individual = bool(RULES["individual"].search(q))
    follow = bool(RULES["follow"].search(q))
    if RULES["listing"].search(q) and individual:
        specialist = "solo"
    if property_id:
        specialist = "implementation"
    linked = [item for item in context if any(row["id"] == item for row in projects)]
    use_context = not explicit and bool(linked) and (
        follow or RULES["titleAsk"].search(q) or specialist in {"role", "contribution", "completion", "ownership", "limitations", "architecture", "testing"}
    )
    chosen = explicit or (linked if use_context else [])
    if not chosen and "game engine" in q and RULES["titleAsk"].search(q):
        engines = [row["id"] for row in projects if row.get("gameEngine")]
        if len(engines) == 1:
            chosen, specialist = engines, "technology"
    ambiguous = (len(explicit) > 4 or specialist == "comparison" and len(chosen) < 2
                 or use_context and len(linked) > 1 and specialist != "comparison"
                 or not chosen and specialist in {"ownership", "role", "completion", "deployment"}
                    and (not technology or follow)
                 or not chosen and (follow and specialist in {"technology", "contribution", "implementation"}
                    or RULES["titleAsk"].search(q) and not technology))
    if fallback in {"education", "availability", "contact", "interests", "cv"} and not chosen and specialist != "professional":
        specialist, ambiguous = fallback, False
    exact_project = any(q in [normalize(name) for name in [row["name"], *aliases.get(row["id"], [])]] for row in projects)
    generic_project = bool(chosen and not specialist and
                           re.search(r"^(?:(?:please )?(?:tell me about|explain|describe|overview of|show me|and what about)\b)", q))
    if chosen and not specialist:
        specialist = "overview" if generic_project or exact_project else "unsupported"
    if len(chosen) > 1 and specialist in {"overview", "purpose"}:
        specialist = "multi"
    if not chosen and specialist == "contribution" and technology and not follow:
        specialist = "skill"
    if not chosen and not ambiguous and specialist not in {"professional", "comparison", "solo", "education", "availability", "contact", "interests", "cv"}:
        specialist = "skill" if skill_scope else fallback
    if specialist == "solo":
        chosen = [row["id"] for row in projects if row.get("ownership") == "solo"]
    subject = "other" if RULES["identityUnknown"].search(q) and not (set(q.split()) & {"hirukshanan", "logachandran"}) else (
        "owner" if RULES["owner"].search(q) or specialist in {"ownership", "role", "contribution", "professional"} else "project"
    )
    return {"intent": specialist, "property": property_id or SPEC["properties"].get(specialist, specialist),
            "type": "boolean" if boolean else "list" if specialist in {"solo", "comparison", "multi"} else "explanation",
            "subject": subject, "projects": chosen[:4], "technologies": technology[:6], "contextual": bool(use_context),
            "ambiguous": bool(ambiguous), "individual": individual,
            "technology_group": "engine" if "engine" in q.split() else "language" if re.search(r"\blanguages?\b", q) else "",
            "claim": q, "tech_aliases": [normalize(alias) for id in technology for alias in aliases.get(id, [])],
            "negated": bool(re.search(r"\b(?:not|never|didn t|doesn t|isn t|wasn t|hasn t|aren t)\b", q))}


def project_answer(query, context, profile):
    focus = context["focus"]
    name, id = focus["name"], focus["id"]
    intent, prop = query["intent"], query["property"]
    boolean = query["type"] == "boolean"
    source = "project:" + id
    details, caveats = [], []
    conclusion, text = "statement", ""
    role = focus.get("role", "")
    ownership = focus.get("ownership")
    size = focus.get("teamSize")
    team = f"a {size}-member collaborative project" if size else "a collaborative project"
    limits = focus.get("limitations", [])
    technologies = list(dict.fromkeys([*focus.get("languages", []), *focus.get("technologies", []),
                                       *(row["skill"]["name"] for row in context.get("skills", []))]))
    rows = context.get("contributions", [])
    tokens = set(query["claim"].split()) - {"project", "developer", "development", "implemented", "built", "using", "what", "does", "with", "role", "does", "work"}
    score = lambda value: len(set(normalize(value).split()) & {word for word in tokens if len(word) > 2})
    ranked = sorted(rows, key=lambda row: -score(row["contribution"]["name"] + " " + row["contribution"]["description"]))
    def evidence(value, ids=()):
        return {"text": value, "sources": list(dict.fromkeys([source, *ids]))}
    def contribution(row):
        item = row["contribution"]
        return evidence(f'{LABELS.get(item["classification"], item["classification"])} — {item["name"]}: {item["description"]}',
                        [link["id"] for link in row["evidence"]])
    if intent == "ownership":
        qualified = boolean and re.search(r"\b(?:for|at|with) (?!a team\b|other (?:people|developers)\b).+", query["claim"])
        if query["subject"] == "other" or not ownership or qualified:
            conclusion = "unknown"
        elif ownership == "solo":
            conclusion = ("no" if re.search(r"\b(?:team project|collaborative|team effort)\b", query["claim"]) else "yes") if boolean else "statement"
            text = f'{name} is an individual project developed by {profile["name"].split()[-1]}.'
            if focus.get("gameEngine"):
                tools = [focus["gameEngine"], *(value for value in focus["technologies"] if normalize(value) in SPEC["languages"])]
                text += " It uses " + " and ".join(tools) + "."
            elif focus["description"]:
                details.append(evidence(focus["description"]))
        else:
            conclusion = ("no" if query["individual"] else "yes") if boolean else "statement"
            text = f"{name} is {team}."
            if role:
                text += f" Hirukshanan’s documented role is {role}."
            elif not query["individual"] and boolean and not re.search(r"\b(?:team project|collaborative|team effort)\b", query["claim"]):
                conclusion = "unknown"
    elif intent == "role":
        if role:
            text = f"Hirukshanan’s role on {name} is {role}." if not boolean else f"The documented role on {name} is {role}."
            requested = re.search(r"\b(?:the|a|an) (.+?)(?: (?:on|for|in) .+)?$", query["claim"])
            conclusion = ("yes" if query["subject"] != "other" and requested and normalize(role) == requested[1] else "unknown") if boolean else "statement"
        elif ownership == "solo":
            text = f"Hirukshanan developed {name} as a solo project."
        own = [row for row in ranked if row["contribution"]["classification"] == "Personally implemented"]
        details.extend(contribution(row) for row in own[:1])
    elif intent == "contribution":
        relevant = ranked
        if boolean:
            nominated = [row["skill"]["name"] for row in context.get("skills", []) if row["skill"]["id"] in query["technologies"]]
            terms = set(word for name in nominated for word in normalize(name).split()
                        if len(word) > 2 and contains(query["claim"], word))
            relevant = [row for row in ranked if terms and terms.intersection(normalize(
                row["contribution"]["name"] + " " + row["contribution"]["description"]).split())]
            own = [row for row in relevant if row["contribution"]["classification"] == "Personally implemented"]
            team_rows = [row for row in relevant if row["contribution"]["classification"] == "Team technology"]
            if query["subject"] == "other":
                conclusion = "unknown"
            elif own and not re.search(r"\band\b", query["claim"]):
                item = own[0]["contribution"]
                conclusion, text = "yes", f'{item["name"]}. {item["description"]}'
            elif team_rows and re.search(r"\bteammate\b", team_rows[0]["contribution"]["description"], re.I):
                conclusion, text = "no", team_rows[0]["contribution"]["description"]
                if ranked_own := next((row for row in ranked if row["contribution"]["classification"] == "Personally implemented"), None):
                    details.append(contribution(ranked_own))
            else:
                conclusion = "unknown"
        else:
            own = [row for row in relevant if row["contribution"]["classification"] == "Personally implemented"]
            if not own and ownership == "solo":
                own = relevant
            if own:
                text = f'Hirukshanan’s work on {name} includes ' + ", ".join(row["contribution"]["name"] for row in own[:3]) + "."
                relevant = own
                if role:
                    details.append(evidence("Role: " + role + "."))
            elif role:
                text = f"Hirukshanan’s documented role on {name} is {role}."
        details.extend(contribution(row) for row in relevant[:4])
    elif intent == "technology":
        if query["technology_group"] == "engine":
            technologies = [focus["gameEngine"]] if focus.get("gameEngine") else []
        elif query["technology_group"] == "language":
            technologies = [value for value in technologies if any(
                normalize(value).split()[:1] == [language] for language in SPEC["languages"])]
        if boolean:
            claim = re.search(r"^(?:does|did|has)\b.*?\b(?:use[sd]?|support(?:s|ed)?) (?:an? |the )?(.+?)(?: (?:yet|in .+|for .+|with .+))?$", query["claim"])
            matched = [value for value in technologies if claim and (contains(normalize(value), claim[1])
                       or any(row["skill"]["name"] == value and row["skill"]["id"] in query["technologies"]
                              and (len(claim[1].split()) == 1 or claim[1] in query["tech_aliases"])
                              for row in context.get("skills", [])))]
            if matched:
                conclusion, text = "yes", f'{name} uses {", ".join(matched[:4])}.'
            else:
                conclusion = "unknown"
        elif technologies:
            text = f'{name} uses {", ".join(technologies[:10])}.'
    elif prop in focus.get("properties", {}):
        assertion = focus["properties"][prop]
        conclusion, text = assertion["conclusion"] if boolean else "statement", assertion["text"]
    elif intent == "completion":
        development = focus.get("development")
        conclusion = ({"ongoing": "no", "prototype": "no", "partial": "partially"}.get(development, "unknown")
                      if boolean else "statement")
        text = f'{name} is {focus["status"].lower()}.' if development == "ongoing" else f'{name} status: {focus["status"]}.'
    elif intent == "deployment":
        deployment = focus.get("deployment")
        if deployment == "live":
            asks_who_or_where = query["subject"] == "owner" or bool(re.search(r"\b(?:on|to)\b", query["claim"]))
            conclusion = ("unknown" if asks_who_or_where else "yes") if boolean else "statement"
            text = f"{name} has a live public website."
        else:
            conclusion = "unknown" if boolean else "statement"
            if deployment == "unverified":
                text = ("Physical FPGA deployment remains unverified." if id == "fpga-pong"
                        else f"Public deployment of {name} remains unverified.")
        caveats.extend(evidence("Scope: " + line) for line in limits if re.search(r"deploy|hardware|physical|production", line, re.I))
    elif intent == "testing":
        text = focus.get("verification", "")
        if boolean and text:
            conclusion = "unknown"
    elif intent == "limitations":
        text = limits[0] if limits else ""
        caveats.extend(evidence("Scope: " + line) for line in limits[1:4])
    elif intent == "architecture":
        text = focus.get("architecture", "")
        if "concurrent" in query["claim"] or "bids" in query["claim"]:
            details.extend(contribution(row) for row in ranked if row["contribution"]["classification"] == "Team technology")
    elif intent == "implementation":
        if prop == "implementation":
            features = sorted(focus.get("features", []), key=lambda feature: -score(feature["title"] + " " + feature["description"]))
            if features and not boolean:
                text = features[0]["description"]
                details.extend(evidence(feature["title"] + ": " + feature["description"]) for feature in features[1:3])
    elif intent in {"overview", "purpose", "multi", "comparison"}:
        text = f'{name}: {focus["description"]}'
        if intent in {"comparison", "multi"}:
            text += f' Status: {focus["status"]}.'
        elif role and intent == "overview":
            text += f" Role: {role}."
    if query["negated"] or conclusion == "unknown" or not text:
        text = UNKNOWN + (" " + text if text and not query["negated"] else "")
        conclusion = "unknown"
    elif conclusion != "statement":
        text = {"yes": "Yes.", "no": "No.", "partially": "Partially."}[conclusion] + " " + text
    if limits and intent not in {"ownership", "limitations", "comparison", "multi"}:
        first = evidence("Scope: " + limits[0])
        if first not in caveats and limits[0] not in text:
            caveats.insert(0, first)
    if boolean and intent == "contribution":
        for line in limits:
            if score(line) > 0 and evidence("Scope: " + line) not in caveats:
                caveats.append(evidence("Scope: " + line))
    if limits and intent in {"comparison", "multi"}:
        caveats.append(evidence("Scope: " + name + ". " + limits[0]))
    if intent == "architecture" and role:
        details.append(evidence("Role: " + role + "."))
    direct_sources = details[0]["sources"] if intent == "contribution" and details else []
    return evidence(text, direct_sources), [*details[:4], *caveats[:4]], conclusion

