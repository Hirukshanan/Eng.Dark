const endpoint = (import.meta.env.VITE_JAC_API_URL ?? '').trim().replace(/\/$/, '');
const idPattern = /^[a-z0-9][a-z0-9:-]{0,79}$/;
const kinds = new Set(['category', 'project', 'skill', 'contribution', 'evidence']);
const validId = value => typeof value === 'string' && idPattern.test(value);
const validNode = node => node && validId(node.id) && kinds.has(node.kind) && typeof node.name === 'string';
const validGraph = graph => Number.isInteger(graph?.revision) && Array.isArray(graph.nodes) && Array.isArray(graph.edges)
  && graph.nodes.every(validNode) && graph.edges.every(edge => validId(edge.from) && validId(edge.to) && typeof edge.kind === 'string');

let snapshotRequest;
const cache = new Map();

export function loadSkillSnapshot() {
  snapshotRequest ??= fetch(import.meta.env.BASE_URL + 'skill-network.json')
    .then(response => {
      if (!response.ok) throw new Error('Cannot load the skill snapshot');
      return response.json();
    })
    .then(graph => {
      if (!validGraph(graph)) throw new Error('Invalid skill snapshot');
      return graph;
    })
    .catch(error => {
      snapshotRequest = undefined;
      throw error;
    });
  return snapshotRequest;
}

async function jacQuery(operation, body, signal, validate) {
  const key = JSON.stringify([operation, body]);
  const cached = cache.get(key);
  if (cached && cached.expires > Date.now()) return cached.data;
  const response = await fetch(endpoint + '/function/' + operation, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'omit',
    signal: AbortSignal.any([signal, AbortSignal.timeout(3000)]),
    body: JSON.stringify(body)
  });
  if (!response.ok) throw new Error('Jac request failed');
  const envelope = await response.json();
  const data = envelope?.data?.result;
  if (!envelope.ok || !validate(data)) throw new Error('Unexpected Jac response');
  if (cache.size >= 64) cache.delete(cache.keys().next().value);
  cache.set(key, { data, expires: Date.now() + 60_000 });
  return data;
}

export function loadLiveGraph(revision, signal) {
  if (!endpoint) return Promise.resolve(null);
  return jacQuery('get_skill_graph', {}, signal, graph => validGraph(graph) && graph.revision === revision);
}

export function loadLiveDetails(node, revision, signal) {
  if (!endpoint || !validId(node.id)) return Promise.resolve(null);
  const operation = node.kind === 'skill' ? 'get_skill_details' : 'get_project_skills';
  return jacQuery(operation, { id: node.id }, signal, details => details?.revision === revision
    && details.focus?.id === node.id && details.focus?.kind === node.kind
    && Array.isArray(details.contributions)
    && details.contributions.every(row => validNode(row.contribution) && Array.isArray(row.evidence) && row.evidence.every(validNode))
    && (node.kind === 'skill'
      ? Array.isArray(details.projects) && details.projects.every(row => validNode(row.project)) && Array.isArray(details.related) && details.related.every(validNode)
      : Array.isArray(details.skills) && details.skills.every(row => validNode(row.skill))));
}

// The static renderer only follows relationships exported in the verified snapshot.
export function readSnapshotDetails(graph, focus) {
  const nodes = new Map(graph.nodes.map(node => [node.id, node]));
  const outgoing = (from, kind) => graph.edges.filter(edge => edge.from === from && edge.kind === kind);
  const isSkill = focus.kind === 'skill';
  const projects = isSkill ? outgoing(focus.id, 'applied-in').map(edge => ({
    project: nodes.get(edge.to), classification: edge.classification
  })) : [];
  const projectIds = new Set(projects.map(({ project }) => project.id));
  const relatedIds = new Set(graph.edges.filter(edge => edge.kind === 'applied-in' && projectIds.has(edge.to) && edge.from !== focus.id).map(edge => edge.from));
  const skills = isSkill ? [] : graph.edges.filter(edge => edge.to === focus.id && edge.kind === 'applied-in').map(edge => ({
    skill: nodes.get(edge.from), classification: edge.classification
  }));
  const contributions = outgoing(focus.id, isSkill ? 'supported-by' : 'has-contribution').map(edge => ({
    contribution: nodes.get(edge.to),
    evidence: outgoing(edge.to, 'demonstrated-by').map(link => nodes.get(link.to))
  }));
  return { focus, projects, related: [...relatedIds].map(id => nodes.get(id)), skills, contributions };
}
