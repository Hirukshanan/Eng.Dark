import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'vite';

const base = process.argv[2] ?? 'http://127.0.0.1:4400';
const fixtures = JSON.parse(await readFile(new URL('./darkx_fixtures.json', import.meta.url)));
const snapshot = JSON.parse(await readFile(new URL('../../public/skill-network.json', import.meta.url)));
const canonical = new Map([['contact', '#/contact'], ['profile', '#/about'], ['skills', '#/skills']]);
for (const node of snapshot.nodes) {
    if (node.kind === 'project') canonical.set('project:' + node.id, '#' + node.route);
    if (node.kind === 'skill') canonical.set('skill:' + node.id, '#/skills');
    if (node.kind === 'evidence') canonical.set(node.id, node.url);
}
const fetchLive = globalThis.fetch;
const savedEndpoint = process.env.VITE_JAC_API_URL;
delete process.env.VITE_JAC_API_URL;
const vite = await createServer({ envDir: false, configLoader: 'runner', server: { middlewareMode: true, hmr: false } });
try {
    globalThis.fetch = async input => {
        assert.match(input, /^(?:\.\/|\/)skill-network\.json$/);
        return Response.json(snapshot);
    };
    const { askDarkX } = await vite.ssrLoadModule('/src/lib/darkx.js');
    for (const fixture of fixtures) {
        const offline = await askDarkX(fixture.question, [], AbortSignal.timeout(5000), false);
        const response = await fetchLive(base + '/function/ask_darkx', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ question: fixture.question }), signal: AbortSignal.timeout(5000)
        });
        assert.equal(response.status, 200, fixture.question);
        const live = (await response.json()).data.result;
        assert.equal(offline.mode, 'static');
        assert.equal(live.mode, 'graph');
        for (const result of [offline, live]) {
            assert.equal(result.revision, snapshot.revision);
            for (const fact of fixture.facts) assert(result.answer.includes(fact), fixture.question + ' (' + result.mode + '): ' + fact);
        }
        assert(live.sourceIds.every(id => canonical.has(id)), fixture.question);
        const liveUrls = live.sourceIds.map(id => canonical.get(id));
        assert(offline.sources.every(source => [...canonical.values()].includes(source.url)), fixture.question);
        if (fixture.project) {
            assert(live.projects.includes(fixture.project), fixture.question);
            assert(offline.projects.some(project => project.id === fixture.project), fixture.question);
        }
        if (fixture.source) {
            assert(live.sourceIds.includes(fixture.source), fixture.question);
            assert(offline.sources.some(source => source.url === canonical.get(fixture.source)), fixture.question);
        }
        if (fixture.unsupported) {
            assert.deepEqual(live.sourceIds, []);
            assert.deepEqual(offline.sources, []);
        } else {
            assert(liveUrls.length && offline.sources.length, fixture.question);
        }
    }
    console.log('Eight shared DarkX fixtures passed in Static and Graph Mode.');
} finally {
    globalThis.fetch = fetchLive;
    if (savedEndpoint !== undefined) process.env.VITE_JAC_API_URL = savedEndpoint;
    await vite.close();
}
