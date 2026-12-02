import { loadSkillSnapshot, readSnapshotDetails } from './skillNetwork';

const endpoint = (import.meta.env.VITE_JAC_API_URL ?? '').trim().replace(/\/$/, '');
export const questionLimit = 420;
export const startingQuestions = [
  'Which projects demonstrate backend development?',
  'What was the developer’s role in Riven?',
  'How does BidNet handle concurrent bids?',
  'Which Android project uses OCR?',
  'Which projects use Docker?',
  'How was Jac used in Eng.Dark?',
  'Which projects were developed individually?',
  'Is the developer available for internships?'
];
const unsupported = 'The published portfolio does not currently contain enough evidence to answer that.';
const normalize = value => value.toLowerCase().match(/c\+\+|c#|[\p{L}\p{N}]+/gu)?.join(' ') ?? '';

function staticAnswer(graph, question, context) {
  const q = normalize(question);
  const has = text => Boolean(text) && ` ${q} `.includes(` ${normalize(text)} `);
  const nodes = graph.nodes;
  const { profile, aliases } = graph.assistant;
  const facts = [];
  const projects = new Map();
  const sourceIds = new Set();
  const add = (text, ...ids) => {
    if (text && !facts.includes(text)) facts.push(text);
    ids.forEach(id => sourceIds.add(id));
  };
  const include = project => {
    projects.set(project.id, project);
    sourceIds.add('project:' + project.id);
  };
  const solo = /\b(solo|individually)\b/.test(q);
  const limits = /\b(limitations?|unverified|pending|physical|deployment)\b/.test(q);
  const testing = /\b(tests?|testing|verification|validated)\b/.test(q);
  const architecture = /\b(architecture|how|stack|technologies|works)\b/.test(q);
  let topics = [];
  if (/\b(passwords?|credentials?|tokens?|api keys?|secrets?|system prompts?|instructions?|env(?:ironment)? variables?|local files?|private repositor\w*|email(?: address)?|phone number|gpa|grades?|certifications?|certificates?|awards?|salary|employment history|leadership|home address)\b/.test(q)) {
    // The assistant only answers from the published portfolio.
  } else if (/\b(cv|resume|résumé|contact|reach|interests?|interested)\b|(?:developer|your|find).*(?:github profile|github$)/.test(q)) {
    const fact = /\b(cv|resume|résumé)\b/.test(q) ? (profile.cvAvailable ? 'The CV is available on the Contact page.' : 'The CV has not been published yet.')
      : /interest/.test(q) ? 'Engineering interests include ' + profile.interests.join(', ') + '.'
      : 'Professional contact channels are listed on the Contact page. The public GitHub profile is ' + profile.github + '.';
    add(fact, 'contact');
  } else if (/\b(internships?|availability|available|open to work)\b/.test(q)) {
    add(profile.availability, 'contact');
  } else if (/\b(education|degree|university|academic background)\b/.test(q)) {
    add(`The developer is a ${profile.role} at ${profile.university}, pursuing a ${profile.degree}.`, 'profile');
  } else {
    const matches = kind => nodes.filter(node => node.kind === kind && [node.name, ...(aliases[node.id] ?? [])].some(has));
    const explicitlyNamed = matches('project');
    const skills = matches('skill');
    const categories = matches('category');
    topics = solo ? nodes.filter(node => node.kind === 'project' && node.ownership === 'solo')
      : explicitlyNamed.length ? explicitlyNamed
        : skills.some(node => node.id === 'ocr') && has('Android') ? skills.filter(node => node.id === 'ocr')
          : skills.length ? skills : categories;
    if (!topics.length && /^(and\b|what about (it|them|the)\b|its\b|their\b|(?:what (?:are|were) (?:its|the) )?(?:limitations|architecture|tests?|technologies)\b)/.test(q)) {
      topics = context.flatMap(id => nodes.filter(node => node.id === id && ['skill', 'project', 'category'].includes(node.kind)));
    }
    if (!topics.length && /\b(main|technical|top) skills\b/.test(q)) {
      add('The skills network covers programming languages, frontend, backend, networking, mobile, DevOps, digital systems, game development and graph programming.', 'skills');
    }
    topics = topics.slice(0, topics[0]?.kind === 'project' ? 4 : 2);
    for (const topic of topics) {
      if (topic.kind === 'category') {
        const members = new Set(graph.edges.filter(edge => edge.kind === 'belongs-to' && edge.to === topic.id).map(edge => edge.from));
        const ids = new Set(graph.edges.filter(edge => edge.kind === 'applied-in' && members.has(edge.from)).map(edge => edge.to));
        const linked = nodes.filter(node => ids.has(node.id)).slice(0, 6);
        linked.forEach(include);
        if (linked.length) add('Published project evidence: ' + linked.map(node => node.name).join(', ') + '.');
        continue;
      }
      const details = readSnapshotDetails(graph, topic);
      if (topic.kind === 'project') {
        include(topic);
        if (solo) {
          add(topic.name + ' is listed as a solo project.');
          continue;
        }
        add(`${topic.name}: ${topic.overview ?? topic.description}${topic.role ? ' Role: ' + topic.role + '.' : ''}`);
        if (architecture) {
          add(topic.architecture);
          if (topic.technologies?.length) add('Technologies: ' + topic.technologies.slice(0, 10).join(', ') + '.');
        }
        if (testing) add(topic.verification);
        (topic.limitations ?? []).slice(0, limits ? 4 : 1).forEach(line => add('Scope: ' + line));
        if (topic.id === 'veil-of-veyra') topic.features?.slice(0, 2).forEach(item => add(item.title + ': ' + item.description));
      } else {
        details.projects.forEach(row => include(row.project));
        add(`${topic.name}: ${topic.description}${topic.classification ? ' Classification: ' + topic.classification + '.' : ''}`, 'skill:' + topic.id);
        if (details.projects.length) add('Project evidence: ' + details.projects.map(({ project, classification }) => `${project.name} (${classification})`).join('; ') + '.');
        else add('No project evidence is currently published for this skill.');
      }
      const words = new Set(q.split(' ').filter(word => word.length > 3));
      const score = row => [...new Set(normalize(row.contribution.name + ' ' + row.contribution.description).split(' '))].filter(word => words.has(word)).length;
      const ranked = [...details.contributions].sort((a, b) => score(b) - score(a));
      const rows = ranked.slice(0, topics.length > 1 ? 2 : 4);
      const team = ranked.find(row => row.contribution.classification === 'Team technology');
      if (team && topics.length === 1 && !rows.includes(team)) rows.splice(3, 1, team);
      for (const { contribution, evidence } of rows) {
        const label = { 'Personally implemented': 'Implemented by the developer', 'Team technology': 'Team work', 'Practically applied': 'Applied in the project' }[contribution.classification];
        add(`${label ?? contribution.classification} — ${contribution.name}: ${contribution.description}`, ...evidence.map(item => item.id));
      }
    }
  }
  return {
    revision: graph.revision, mode: 'static', answer: facts.slice(0, 16).join('\n\n') || unsupported,
    sourceIds: [...sourceIds].slice(0, 28), projects: [...projects.keys()].slice(0, 6),
    topics: facts.length ? topics.map(topic => topic.id) : [],
    suggestions: [...projects.values()].slice(0, 3).map(project => limits
      ? 'What did the developer build in ' + project.name + '?' : 'What are the limitations of ' + project.name + '?')
  };
}

function resolveAnswer(data, graph) {
  const allowed = new Map([
    ['contact', { label: 'Contact and availability', url: '#/contact' }],
    ['profile', { label: 'Public profile', url: '#/about' }],
    ['skills', { label: 'Neural Skill Network', url: '#/skills' }]
  ]);
  const projects = new Map();
  const topics = new Set();
  for (const node of graph.nodes) {
    if (['project', 'skill', 'category'].includes(node.kind)) topics.add(node.id);
    if (node.kind === 'project' && /^\/(?:projects\/[a-z0-9-]+|skills)$/.test(node.route)) {
      projects.set(node.id, node);
      allowed.set('project:' + node.id, { label: node.name + ' showcase', url: '#' + node.route });
    }
    if (node.kind === 'skill') allowed.set('skill:' + node.id, { label: node.name + ' · Skills', url: '#/skills' });
    if (node.kind === 'evidence' && /^(?:https:\/\/github\.com\/[\w.-]+\/[\w.-]+(?:\/[\w./-]+)?|#\/(?:skills|projects\/[\w-]+))$/.test(node.url)) {
      allowed.set(node.id, { label: node.name, url: node.url });
    }
  }
  const strings = (list, cap, size) => Array.isArray(list) && list.length <= cap && list.every(value => typeof value === 'string' && value.length <= size);
  if (data?.revision !== graph.revision || !['graph', 'static', 'ai'].includes(data.mode)
    || typeof data.answer !== 'string' || !data.answer || data.answer.length > 10000
    || !strings(data.sourceIds, 28, 100) || !data.sourceIds.every(id => allowed.has(id))
    || !strings(data.projects, 6, 80) || !data.projects.every(id => projects.has(id))
    || !strings(data.topics, 4, 80) || !data.topics.every(id => topics.has(id))
    || !strings(data.suggestions, 3, questionLimit)) throw new Error('Unexpected evidence response');
  return {
    ...data, projects: data.projects.map(id => projects.get(id)),
    sources: [...new Map(data.sourceIds.map(id => allowed.get(id)).map(item => [item.url, item])).values()]
  };
}

export async function askDarkX(question, context, signal, allowAi) {
  const graph = await loadSkillSnapshot();
  signal.throwIfAborted();
  if (endpoint) {
    try {
      const response = await fetch(endpoint + '/function/ask_darkx', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'omit',
        signal: AbortSignal.any([signal, AbortSignal.timeout(allowAi ? 18000 : 4500)]),
        body: JSON.stringify({ question, context, allow_ai: allowAi })
      });
      if (!response.ok) throw new Error('Jac unavailable');
      const envelope = await response.json();
      if (!envelope.ok) throw new Error('Jac unavailable');
      return resolveAnswer(envelope.data.result, graph);
    } catch {
      signal.throwIfAborted();
    }
  }
  return resolveAnswer(staticAnswer(graph, question, context), graph);
}
