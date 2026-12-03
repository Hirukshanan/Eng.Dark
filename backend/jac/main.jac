import json;
import contact_delivery as _contact;

def:pub contact_status() -> dict[str, bool] {
    return {"enabled": _contact.enabled() as bool};
}

def:pub send_contact_message(name: str, email: str, category: str, subject: str, message: str, website: str = "") -> dict[str, str] {
    return _contact.send(name, email, category, subject, message, website) as dict[str, str];
}

import darkx_support as _dx;
import darkx_agent as _agent;
import from pathlib { Path }

node Record {
    has data: dict[str, any];
}
node SkillCategory(Record) {}
node Skill(Record) {
    has attribution: dict[str, str] = {};
}
node Project(Record) {}
node Contribution(Record) {}
node Evidence(Record) {}
node KnowledgeBase {
    has revision: int;
}
edge Catalogued {}
edge BelongsTo: Skill --> SkillCategory {}
edge AppliedIn: Skill --> Project {}
edge HasContribution: Project --> Contribution {}
edge SupportedBy: Skill --> Contribution {}
edge DemonstratedBy: Contribution --> Evidence {}

def _make_record(item: dict[str, any]) -> Record {
    if item["kind"] == "category" { return SkillCategory(data=item); }
    if item["kind"] == "skill" { return Skill(data=item); }
    if item["kind"] == "project" { return Project(data=item); }
    if item["kind"] == "contribution" { return Contribution(data=item); }
    if item["kind"] == "evidence" { return Evidence(data=item); }
    raise ValueError("Unknown graph node type");
}

def _seed_graph(snapshot: dict[str, any]) -> KnowledgeBase {
    # One ephemeral graph per server process. Each public request reads the same graph.
    records: dict[str, Record] = {};
    base = KnowledgeBase(revision=int(snapshot["revision"]));
    for value in (snapshot["nodes"] as list[dict[str, any]]) {
        item: dict[str, any] = value;
        record = _make_record(item);
        if str(item["id"]) in records {
            raise ValueError("Duplicate graph node ID");
        }
        records[str(item["id"])] = record;
        base +>:Catalogued():+> record;
    }
    seen: set[str] = set();
    for link in (snapshot["edges"] as list[dict[str, str]]) {
        key = link["from"] + "/" + link["to"] + "/" + link["kind"];
        if key in seen { raise ValueError("Duplicate graph relationship"); }
        seen.add(key);
        origin = records[link["from"]];
        target = records[link["to"]];
        match link["kind"] {
            case "belongs-to": (origin as Skill) +>:BelongsTo():+> (target as SkillCategory);
            case "applied-in":
                (origin as Skill).attribution[str(target.data["id"])] = link["classification"];
                (origin as Skill) +>:AppliedIn():+> (target as Project);
            case "has-contribution": (origin as Project) +>:HasContribution():+> (target as Contribution);
            case "supported-by": (origin as Skill) +>:SupportedBy():+> (target as Contribution);
            case "demonstrated-by": (origin as Contribution) +>:DemonstratedBy():+> (target as Evidence);
            case _: raise ValueError("Unknown graph relationship");
        }
    }
    return base;
}

def _read_snapshot() -> dict[str, any] {
    path = Path(str(__file__)).resolve().parents[2] / "public" / "skill-network.json";
    return json.loads(path.read_text(encoding="utf-8")) as dict[str, any];
}

glob graph: KnowledgeBase = _seed_graph(_read_snapshot());
glob darkx_public: dict[str, any] = (_read_snapshot()["assistant"] as dict[str, any]);

def _error(code: str) -> dict[str, any] {
    return {"revision": graph.revision, "error": code};
}

def _valid(value: str) -> bool {
    return len(value) <= 80;
}

def _find_record(id: str, kind: str) -> (Record | None) {
    for entry in [graph ->:Catalogued:->][?:Record] {
        if entry.data["id"] == id and entry.data["kind"] == kind { return entry; }
    }
    return None;
}

def _in_category(skill: Skill, category: str) -> bool {
    if not category { return True; }
    for c in [skill ->:BelongsTo:->][?:SkillCategory] {
        if c.data["id"] == category { return True; }
    }
    return False;
}

def _relationship(origin: Record, target: Record, kind: str, classification: str = "") -> dict[str, any] {
    return {"from": origin.data["id"], "to": target.data["id"], "kind": kind, "classification": classification};
}

def:pub get_skill_graph(category: str = "") -> dict[str, any] {
    if not _valid(category) { return _error("invalid_category"); }
    if category and _find_record(category, "category") is None { return _error("unknown_category"); }
    nodes: dict[str, dict[str, any]] = {};
    edges: list[dict[str, any]] = [];
    for item in [graph ->:Catalogued:->][?:Record] {
        if isinstance(item, SkillCategory) and (not category or item.data["id"] == category) {
            nodes[item.data["id"]] = item.data;
        }
        if isinstance(item, Skill) and _in_category(item, category) {
            nodes[item.data["id"]] = item.data;
            for c in [item ->:BelongsTo:->][?:SkillCategory] {
                edges.append(_relationship(item, c, "belongs-to"));
            }
            for p in [item ->:AppliedIn:->][?:Project] {
                nodes[p.data["id"]] = p.data;
                edges.append(_relationship(item, p, "applied-in", item.attribution[str(p.data["id"])]));
            }
        }
    }
    return {"revision": graph.revision, "nodes": list(nodes.values()), "edges": edges};
}

def:pub search_skills(query: str = "", category: str = "") -> dict[str, any] {
    if not _valid(query) or not _valid(category) { return _error("invalid_input"); }
    if category and _find_record(category, "category") is None { return _error("unknown_category"); }
    term = query.strip().casefold();
    skills: list[dict[str, any]] = [];
    for skill in [graph ->:Catalogued:->][?:Skill] {
        if _in_category(skill, category) and (
            term in skill.data["name"].casefold()
            or any(term in c.data["name"].casefold() for c in [skill ->:BelongsTo:->][?:SkillCategory])
            or any(term in p.data["name"].casefold() for p in [skill ->:AppliedIn:->][?:Project])
        ) {
            skills.append(skill.data);
        }
    }
    return {"revision": graph.revision, "skills": skills};
}

walker EvidenceWalk {
    has nodes: dict[str, dict[str, any]] = {};

    can visit_contributions with Contribution entry {
        self.nodes[here.data["id"]] = here.data;
        visit [->:DemonstratedBy:->][?:Evidence];
    }

    can collect_evidence with Evidence entry {
        self.nodes[here.data["id"]] = here.data;
    }
}

def _skill_projects(skill: Skill) -> list[dict[str, any]] {
    return [{"project": p.data, "classification": skill.attribution[str(p.data["id"])]} for p in [skill ->:AppliedIn:->][?:Project]];
}

def _related(skill: Skill) -> list[dict[str, any]] {
    # Related skills share an attributed project with the selected skill.
    results: dict[str, dict[str, any]] = {};
    for p in [skill ->:AppliedIn:->][?:Project] {
        for peer in [p <-:AppliedIn:<-][?:Skill] {
            if peer.data["id"] != skill.data["id"] { results[peer.data["id"]] = peer.data; }
        }
    }
    return list(results.values());
}

def _evidence_for(contributions: list[Contribution]) -> list[dict[str, any]] {
    rows: list[dict[str, any]] = [];
    for c in contributions {
        collected = c spawn EvidenceWalk();
        rows.append({"contribution": c.data, "evidence": [value for value in collected.nodes.values() if value["kind"] == "evidence"]});
    }
    return rows;
}

def:pub get_skill_details(id: str) -> dict[str, any] {
    if not _valid(id) { return _error("invalid_input"); }
    skill = _find_record(id, "skill");
    if not isinstance(skill, Skill) { return _error("unknown_skill"); }
    return {
        "revision": graph.revision, "focus": skill.data, "projects": _skill_projects(skill),
        "contributions": _evidence_for([skill ->:SupportedBy:->][?:Contribution]), "related": _related(skill)
    };
}

def:pub get_project_skills(id: str) -> dict[str, any] {
    if not _valid(id) { return _error("invalid_input"); }
    project = _find_record(id, "project");
    if not isinstance(project, Project) { return _error("unknown_project"); }
    return {
        "revision": graph.revision, "focus": project.data,
        "skills": [{"skill": skill.data, "classification": skill.attribution[id]} for skill in [project <-:AppliedIn:<-][?:Skill]],
        "contributions": _evidence_for([project ->:HasContribution:->][?:Contribution])
    };
}

def:pub get_related_skills(id: str) -> dict[str, any] {
    if not _valid(id) { return _error("invalid_input"); }
    skill = _find_record(id, "skill");
    if not isinstance(skill, Skill) { return _error("unknown_skill"); }
    return {"revision": graph.revision, "skills": _related(skill)};
}

def:pub get_portfolio_context(kind: str, id: str) -> dict[str, any] {
    if not _valid(kind) or not _valid(id) or not id { return _error("invalid_input"); }
    match kind {
        case "skill": return get_skill_details(id);
        case "project": return get_project_skills(id);
        case "category": return get_skill_graph(id);
        case _: return _error("invalid_kind");
    }
}

def:pub ask_darkx(question: str, context: list[str] | None = None, allow_ai: bool = False, client: str = "", consent: str = "", history: list[dict[str, str]] | None = None, status_only: bool = False) -> dict[str, any] {
    if status_only and not question { return {"agent": _agent.availability()}; }
    topics = context if context is not None else [];
    if len(question) > 420 or not question.strip() or len(topics) > 4 or any(not _valid(id) for id in topics) {
        return _error("invalid_question");
    }
    prior = history if history is not None else [];
    if history is not None and (not allow_ai or consent != "darkx-chat-v2" or not _agent.valid_history(prior)) {
        return _error("invalid_history");
    }
    with _dx._request_budget.lease() as allowed {
        if not allowed { return _error("rate_limited"); }
        agent_status: str = "";
        if allow_ai and consent == "darkx-chat-v2" and client {
            catalog = [entry.data for entry in [graph ->:Catalogued:->][?:Record] if not isinstance(entry, Evidence)];
            agent_answer = _agent.respond(question, prior, client, graph.revision, catalog, darkx_public["profile"], get_portfolio_context);
            if agent_answer is not None {
                result = agent_answer as dict[str, any];
                if "mode" in result { return result; }
                agent_status = str(result.get("agent_status", "unavailable"));
            }
        }
        interpreted = _dx._conversation(question, graph.revision);
        normalized = str(interpreted[0]);
        local = interpreted[1];
        if local is not None {
            local_result = local as dict[str, any];
            if agent_status { local_result["agent_status"] = agent_status; }
            return local_result;
        }
        records = [entry.data for entry in [graph ->:Catalogued:->][?:Record] if not isinstance(entry, Evidence)];
        if not agent_status {
            educational = _agent.portfolio_only(question, records, graph.revision);
            if educational is not None { return educational as dict[str, any]; }
        }
        owners: dict[str, str] = {};
        for p in [graph ->:Catalogued:->][?:Project] {
            for row in [p ->:HasContribution:->][?:Contribution] {
                owners[str(row.data["id"])] = str(p.data["id"]);
            }
        }
        plan = _dx._rank_topics(normalized, topics, records, darkx_public["aliases"], owners);
        contexts: list[dict[str, any]] = [];
        for topic in (plan["topics"] as list[dict[str, str]]) {
            contexts.append(get_portfolio_context(topic["kind"], topic["id"]));
        }
        fallback = _dx._response(plan, contexts, darkx_public["profile"], graph.revision, False) as dict[str, any];
        if agent_status { fallback["agent_status"] = agent_status; }
        return fallback;
    }
    return _error("unavailable");
}
test {
    first = _seed_graph(_read_snapshot());
    second = _seed_graph(_read_snapshot());
    first_ids = [str(record.data["id"]) for record in [first ->:Catalogued:->][?:Record]];
    second_ids = [str(record.data["id"]) for record in [second ->:Catalogued:->][?:Record]];
    assert first.revision == second.revision;
    assert first_ids == second_ids;
    assert len(first_ids) == len(set(first_ids));
}

test "verified ownership uses graph evidence" {
    answer = ask_darkx("did hirukshanan created the game veil of veyra");
    assert str(answer["answer"]).startswith("Yes. Veil of Veyra is an individual project");
    assert "project:veil-of-veyra" in (answer["sourceIds"] as list[str]);
}

test {
    details = get_skill_details("ocr");
    assert details["focus"]["id"] == "ocr";
    assert details["projects"][0]["project"]["id"] == "warrio";
    assert len(details["contributions"][0]["evidence"] as list[dict[str, any]]) > 0;
    assert get_skill_details("unknown")["error"] == "unknown_skill";
}
