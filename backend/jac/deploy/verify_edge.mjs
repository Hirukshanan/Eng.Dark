import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const base = process.argv[2] ?? 'http://127.0.0.1:4400';
const origin = process.argv[3] ?? 'http://127.0.0.1:4173';
const snapshot = JSON.parse(await readFile(new URL('../../../public/skill-network.json', import.meta.url)));

async function check(path, status, options = {}) {
    const res = await fetch(base + path, { ...options, signal: AbortSignal.timeout(6000) });
    assert.equal(res.status, status, (options.method ?? 'GET') + ' ' + path);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    if (status !== 204) assert.match(res.headers.get('content-type') ?? '', /^application\/json/, (options.method ?? 'GET') + ' ' + path);
    const body = status === 204 ? null : await res.json();
    if (status >= 400) assert.deepEqual(Object.keys(body), ['error']);
    return { headers: res.headers, body };
}

const post = (op, body, status = 200, requestOrigin = origin) =>
    check('/function/' + op, status, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: requestOrigin },
        body: JSON.stringify(body)
    });

assert.deepEqual((await check('/livez', 200)).body, { status: 'ok' });
assert.deepEqual((await check('/readyz', 200)).body, { status: 'ready' });
const operations = [
    ['get_skill_graph', {}], ['search_skills', { query: 'docker' }],
    ['get_skill_details', { id: 'ocr' }], ['get_project_skills', { id: 'riven' }],
    ['get_related_skills', { id: 'ocr' }], ['get_portfolio_context', { kind: 'project', id: 'riven' }],
    ['ask_darkx', { question: 'What was the role in Riven?', allow_ai: true }],
    ['contact_status', {}], ['send_contact_message', {
        name: 'Staging check', email: 'visitor@example.invalid', category: 'General inquiry',
        subject: 'Staging check', message: 'Disabled delivery check.'
    }]
];
for (const [op, body] of operations) {
    const result = await post(op, body);
    assert.equal(result.headers.get('access-control-allow-origin'), origin);
    assert.equal(result.headers.get('set-cookie'), null);
    assert.equal(result.body.ok, true);
    const data = result.body.data.result;
    if (op === 'contact_status') assert.deepEqual(data, { enabled: false });
    else if (op === 'send_contact_message') assert.deepEqual(data, { status: 'unavailable' });
    else {
        assert.equal(data.revision, snapshot.revision);
        if (op === 'ask_darkx') assert.equal(data.mode, 'graph');
    }
}

for (const path of ['/', '/functions', '/walkers', '/__build_status', '/protected', '/user/info',
    '/static/client.js', '/cl/index', '/__jac/function/get_skill_graph', '/walker/EvidenceWalk',
    '/function/_seed_graph', '/function/get_skill_graph/', '/function/get_skill_graph?x=1',
    '/function/%67et_skill_graph', '/function//get_skill_graph', '/FUNCTION/get_skill_graph']) {
    await check(path, 404);
}
for (const path of ['/user/register', '/user/login', '/cl/__error__', '/walker/EvidenceWalk']) {
    await check(path, 404, { method: 'POST' });
}
await check('/user/password', 404, { method: 'PUT' });
for (const method of ['GET', 'PUT', 'DELETE']) await check('/function/get_skill_graph', 405, { method });
await check('/function/get_skill_graph', 415, { method: 'POST', body: '{}' });
await check('/function/get_skill_graph', 400, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"category":'
});
await post('get_skill_graph', { category: false }, 400);
await post('get_skill_graph', { category: 'x'.repeat(81) }, 400);
await post('get_skill_details', {}, 400);
await post('get_skill_details', { id: 'ocr', unused: true }, 400);
await post('get_related_skills', { id: 'not-a-skill' });
await post('ask_darkx', { question: 'Riven', context: [42] }, 400);
await post('ask_darkx', { question: 'Riven', allow_ai: true, client: '192.0.2.10' }, 400);
await post('ask_darkx', { question: 'x'.repeat(421) }, 400);
await post('search_skills', { query: 'x'.repeat(5000) }, 413);
await post('send_contact_message', { message: 'x'.repeat(25000) }, 413);

const preflight = (requestOrigin, method, headers, status) =>
    check('/function/get_skill_graph', status, {
        method: 'OPTIONS', headers: {
            Origin: requestOrigin,
            'Access-Control-Request-Method': method,
            'Access-Control-Request-Headers': headers
        }
    });
assert.equal((await preflight(origin, 'POST', 'content-type', 204)).headers.get('access-control-allow-origin'), origin);
assert.equal((await preflight('https://denied.example.invalid', 'POST', 'content-type', 403)).headers.get('access-control-allow-origin'), null);
await preflight(origin, 'GET', 'content-type', 403);
await preflight(origin, 'POST', 'authorization', 403);
assert.equal((await post('contact_status', {}, 403, 'https://denied.example.invalid')).headers.get('access-control-allow-origin'), null);

// A single small burst verifies the contact rate bucket. SMTP remains disabled.
let throttled = false;
for (let i = 0; i < 4; i++) {
    const response = await fetch(base + '/function/send_contact_message', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '192.0.2.' + (i + 1) },
        body: JSON.stringify(operations.at(-1)[1]), signal: AbortSignal.timeout(6000)
    });
    if (response.status === 429) { throttled = true; break; }
    assert.equal(response.status, 200);
}
assert(throttled, 'contact rate limit must use the transport address');
assert.deepEqual((await post('contact_status', {})).body.data.result, { enabled: false });
console.log('Edge passed nine operations, health, route and method restrictions, input bounds, CORS, and contact rate isolation.');
