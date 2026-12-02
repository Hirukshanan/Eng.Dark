import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const edge = process.argv.includes('--edge');
const base = process.argv[2] ?? 'http://127.0.0.1:4242';
const snapshot = JSON.parse(await readFile(new URL('../../public/skill-network.json', import.meta.url)));
const nodes = new Map(snapshot.nodes.map(node => [node.id, node]));
const signature = ({ from, to, kind }) => [from, to, kind].join('/');
const ordered = (items, key) => [...items].sort((a, b) => key(a).localeCompare(key(b)));

async function query(operation, body = {}, rejection = false) {
  if (edge) await new Promise(resolve => setTimeout(resolve, 55));
  const response = await fetch(base + '/function/' + operation, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  });
  if (rejection && edge) {
    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), { error: 'invalid_request' });
    return { error: 'invalid_request' };
  }
  assert.equal(response.status, 200);
  const envelope = await response.json();
  assert.equal(envelope.ok, true);
  assert.equal(envelope.data.result.revision, snapshot.revision);
  return envelope.data.result;
}

assert.equal(nodes.size, snapshot.nodes.length);
assert.equal(new Set(snapshot.edges.map(signature)).size, snapshot.edges.length);
assert(snapshot.edges.every(({ from, to }) => nodes.has(from) && nodes.has(to)));

const live = await query('get_skill_graph');
assert.deepEqual(live, await query('get_skill_graph'));
assert.deepEqual(live, await query('get_skill_graph'));
assert.deepEqual(ordered(live.nodes, item => item.id), ordered(snapshot.nodes.filter(item => ['skill', 'project', 'category'].includes(item.kind)), item => item.id));
assert.deepEqual(ordered(live.edges, signature), ordered(snapshot.edges.filter(edge => ['belongs-to', 'applied-in'].includes(edge.kind)), signature));

for (const category of snapshot.nodes.filter(node => node.kind === 'category')) {
  const filtered = await query('get_skill_graph', { category: category.id });
  assert.deepEqual(filtered.nodes.filter(node => node.kind === 'skill').map(node => node.id).sort(),
    snapshot.edges.filter(edge => edge.kind === 'belongs-to' && edge.to === category.id).map(edge => edge.from).sort());
  assert.deepEqual(filtered, await query('get_portfolio_context', { kind: 'category', id: category.id }));
}

for (const node of snapshot.nodes.filter(node => node.kind === 'skill' || node.kind === 'project')) {
  const skillFocus = node.kind === 'skill';
  const details = await query(skillFocus ? 'get_skill_details' : 'get_project_skills', { id: node.id });
  assert.deepEqual(details.focus, node);
  const associations = snapshot.edges.filter(edge => edge.kind === 'applied-in' && (skillFocus ? edge.from : edge.to) === node.id);
  const expected = associations.map(edge => ({
    [skillFocus ? 'project' : 'skill']: nodes.get(skillFocus ? edge.to : edge.from), classification: edge.classification
  }));
  const assocKey = item => (item.project ?? item.skill).id;
  assert.deepEqual(ordered(skillFocus ? details.projects : details.skills, assocKey), ordered(expected, assocKey));
  const contributions = snapshot.edges.filter(edge => edge.from === node.id && edge.kind === (skillFocus ? 'supported-by' : 'has-contribution'))
    .map(edge => ({
      contribution: nodes.get(edge.to),
      evidence: snapshot.edges.filter(link => link.from === edge.to && link.kind === 'demonstrated-by').map(link => nodes.get(link.to))
    }));
  assert.deepEqual(ordered(details.contributions, row => row.contribution.id), ordered(contributions, row => row.contribution.id));
}
for (const [id, name] of [['cpp', 'C++'], ['csharp', 'C#']]) {
  const result = await query('get_skill_details', { id });
  assert.equal(result.focus.classification, 'Self-reported knowledge');
  assert.deepEqual(result.projects, []);
  assert.deepEqual(result.contributions, []);
  assert((await query('search_skills', { query: name, category: 'languages' })).skills.some(skill => skill.id === id));
}
assert((await query('search_skills', { query: 'Riven' })).skills.some(skill => skill.id === 'postgresql'));
assert((await query('get_skill_graph', { category: 'interests' })).nodes.some(node => node.id === 'cybersecurity' && node.classification === 'Exploring'));
const docker = await query('get_skill_details', { id: 'docker' });
assert.deepEqual(docker, await query('get_portfolio_context', { kind: 'skill', id: 'docker' }));
assert.deepEqual(docker.related, (await query('get_related_skills', { id: 'docker' })).skills);
assert(docker.related.some(node => node.id === 'jenkins'));
assert.deepEqual((await query('search_skills', { query: ' DoCkEr ' })).skills.map(node => node.id), ['docker']);
assert.deepEqual((await query('search_skills', { query: 'unknown-query' })).skills, []);
assert.equal((await query('search_skills', { category: 'no-category' })).error, 'unknown_category');
assert.equal((await query('search_skills', { query: 'a'.repeat(81) }, true)).error, edge ? 'invalid_request' : 'invalid_input');
assert.equal((await query('get_skill_details', { id: 'missing' })).error, 'unknown_skill');
assert.equal((await query('get_project_skills', { id: 'missing' })).error, 'unknown_project');
assert.equal((await query('get_portfolio_context', { kind: 'unknown', id: 'docker' }, true)).error, edge ? 'invalid_request' : 'invalid_kind');
for (const path of ['/function/_seed_graph', '/function/seed_graph', '/walker/EvidenceWalk']) {
  const response = await fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  assert([401, 404].includes(response.status), path + ' must be inaccessible anonymously');
}
assert.deepEqual(await query('get_skill_graph'), live);
console.log('Verified all categories, skills, projects, evidence, classifications, public read-only behavior and live/snapshot parity.');
