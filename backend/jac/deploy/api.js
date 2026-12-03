// oxlint-disable no-unused-vars -- This njs runtime requires a binding in each catch clause.
const schemas = {
    get_skill_graph: { category: 'id?' },
    search_skills: { query: 'query?', category: 'id?' },
    get_skill_details: { id: 'id' },
    get_project_skills: { id: 'id' },
    get_related_skills: { id: 'id' },
    get_portfolio_context: { kind: 'kind', id: 'id' },
    ask_darkx: { question: 420, context: 'context?', allow_ai: 'boolean?', consent: 'consent?', history: 'history?', status_only: 'boolean?' },
    contact_status: {},
    send_contact_message: { name: 80, email: 254, category: 40, subject: 160, message: 3000, website: 'trap?' }
};

function identifier(value) {
    return typeof value === 'string' && /^[a-z0-9][a-z0-9-]{0,79}$/.test(value) && !/[\r\n]/.test(value);
}

function matches(rule, value) {
    switch (rule) {
        case 'id': return identifier(value);
        case 'id?': return value === '' || identifier(value);
        case 'query?': return typeof value === 'string' && value.length <= 80;
        case 'kind': return ['skill', 'project', 'category'].includes(value);
        case 'context?': return value === null || (Array.isArray(value) && value.length <= 4 && value.every(identifier));
        case 'consent?': return value === 'darkx-chat-v2';
        case 'history?': return Array.isArray(value) && value.length <= 4 && value.every((turn, i) =>
            turn && typeof turn === 'object' && !Array.isArray(turn) && Object.keys(turn).length === 2
            && turn.role === (i % 2 === 0 ? 'user' : 'assistant')
            && typeof turn.content === 'string' && turn.content.length > 0 && turn.content.length <= 420)
            && value.length % 2 === 0;
        case 'boolean?': return typeof value === 'boolean';
        case 'trap?': return value === '';
        default: return typeof value === 'string' && value.length <= rule;
    }
}

function valid(body, schema) {
    return body !== null && typeof body === 'object' && !Array.isArray(body)
        && Object.keys(body).every(key => Object.prototype.hasOwnProperty.call(schema, key))
        && Object.keys(schema).every(key => Object.prototype.hasOwnProperty.call(body, key)
            ? matches(schema[key], body[key])
            : typeof schema[key] === 'string' && schema[key].endsWith('?'));
}

function json(r, status, value) {
    r.headersOut['Content-Type'] = 'application/json';
    r.return(status, JSON.stringify(value));
}

async function readJac(r, operation, body) {
    const response = await r.subrequest('/__jac/function/' + operation, {
        method: 'POST',
        body: JSON.stringify(body)
    });
    if (response.status !== 200) return null;
    const envelope = JSON.parse(response.responseText);
    const result = envelope.ok && envelope.data && envelope.data.result;
    return result && typeof result === 'object' && !Array.isArray(result) ? result : null;
}

async function serve(r) {
    const operation = r.variables.operation;
    const origin = r.headersIn.Origin;
    if (origin && origin !== r.variables.allowed_origin) return json(r, 403, { error: 'origin_denied' });

    if (r.method === 'OPTIONS') {
        const headers = (r.headersIn['Access-Control-Request-Headers'] || '').toLowerCase().trim();
        if (!origin || r.headersIn['Access-Control-Request-Method'] !== 'POST' || (headers && headers !== 'content-type')) {
            return json(r, 403, { error: 'preflight_denied' });
        }
        r.headersOut['Access-Control-Allow-Methods'] = 'POST';
        r.headersOut['Access-Control-Allow-Headers'] = 'Content-Type';
        r.headersOut['Access-Control-Max-Age'] = '300';
        r.return(204);
        return;
    }

    if (r.method !== 'POST') {
        r.headersOut.Allow = 'POST, OPTIONS';
        return json(r, 405, { error: 'method_not_allowed' });
    }
    if (!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(r.headersIn['Content-Type'] || '')) {
        return json(r, 415, { error: 'json_required' });
    }

    let body;
    try {
        if (operation !== 'send_contact_message' && r.requestBuffer && r.requestBuffer.length > 4096) {
            return json(r, 413, { error: 'request_too_large' });
        }
        body = JSON.parse(r.requestText);
    } catch (_error) {
        return json(r, 400, { error: 'invalid_request' });
    }
    if (!valid(body, schemas[operation])) return json(r, 400, { error: 'invalid_request' });

    if (operation === "ask_darkx") {
        if (Object.prototype.hasOwnProperty.call(body, 'status_only') &&
            (body.status_only !== true || body.question !== '' || Object.keys(body).length !== 2)) {
            return json(r, 400, { error: 'invalid_request' });
        }
        if (Object.prototype.hasOwnProperty.call(body, 'history') && (body.allow_ai !== true || body.consent !== 'darkx-chat-v2')) {
            return json(r, 400, { error: 'consent_required' });
        }
        if (body.allow_ai === true && body.consent === 'darkx-chat-v2') body.client = r.variables.remote_addr;
    }
    try {
        const result = await readJac(r, operation, body);
        if (result) return json(r, 200, { ok: true, data: { result } });
    } catch (_error) {
        // The public boundary never returns upstream diagnostics.
    }
    return json(r, 503, { error: 'unavailable' });
}

async function ready(r) {
    try {
        const result = await readJac(r, 'get_skill_details', { id: 'ocr' });
        if (result && Number.isSafeInteger(result.revision) && result.focus.id === 'ocr'
            && result.projects.some(row => row.project.id === 'warrio')
            && result.contributions.some(row => row.evidence.length > 0)) {
            return json(r, 200, { status: 'ready' });
        }
    } catch (_error) {
        // Only readiness state is public.
    }
    return json(r, 503, { error: 'unavailable' });
}

export default { serve, ready };
