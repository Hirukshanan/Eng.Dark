import { loadSkillSnapshot, readSnapshotDetails } from './skillNetwork';
import conversation from '../../backend/jac/darkx_conversation.json';
import routing from '../../backend/jac/darkx_routing.json';
import { interpret, specificAnswer } from './darkxQuery';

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
const normalize = value => value.toLowerCase().match(/c\+\+|c#|[\p{L}\p{N}]+/gu)?.join(' ') ?? '';
const rules = Object.fromEntries(['restricted', 'greetingPrefix', 'unsupportedClaims', 'definitionPrefix', 'unrelated', 'portfolioSignals', 'followUp', 'featureClaim']
  .map(key => [key, new RegExp(conversation[key])]));
const replies = Object.entries(conversation.replies).filter(([, reply]) => reply.pattern)
  .map(([kind, reply]) => [kind, new RegExp(reply.pattern)]);
const concepts = conversation.concepts.map(concept => ({ ...concept, pattern: new RegExp('^(?:' + concept.pattern + ')$') }));

function localAnswer(kind, revision = null, concept) {
  const projects = concept ? [concept.project] : [];
  return {
    revision, mode: 'local', kind, ai_status: null,
    answer: concept?.answer ?? conversation.replies[kind].answer,
    projects, sourceIds: projects.map(id => 'project:' + id),
    suggestions: concept ? [concept.suggestion] : [], topics: projects
  };
}

function classifyConversation(question) {
  const q = normalize(question);
  if (rules.restricted.test(q)) return { kind: 'unsupported' };
  const stripped = q.replace(rules.greetingPrefix, '').trim();
  for (const text of [q, stripped]) {
    const match = replies.find(([, pattern]) => pattern.test(text));
    if (match) return { kind: match[0] };
  }
  if (rules.unsupportedClaims.test(stripped)) return { kind: 'unsupported' };
  const definition = stripped.replace(rules.definitionPrefix, '');
  const concept = definition !== stripped && concepts.find(item => item.pattern.test(definition));
  if (concept) return { kind: 'concept', concept };
  if (rules.unrelated.test(stripped)) return { kind: 'unrelated' };
  return { question: stripped };
}

function staticAnswer(graph, q, context) {
  const contains = (text, phrase) => Boolean(phrase) && ` ${text} `.includes(` ${phrase} `);
  const has = text => contains(q, normalize(text));
  const nodes = graph.nodes;
  const { profile, aliases } = graph.assistant;
  const fallback = /\b(cv|resume|résumé)\b/.test(q) ? 'cv'
    : /\b(interests?|interested)\b/.test(q) ? 'interests'
      : /\b(contact|reach)\b|(?:developer|your|find).*(?:github profile|github$)/.test(q) ? 'contact'
        : /\b(internships?|availability|available|open to work)\b/.test(q) ? 'availability'
          : /\b(education|degree|university|academic background)\b/.test(q) ? 'education' : 'overview';
  const query = interpret(q, context, nodes, aliases, fallback);
  const specific = specificAnswer(graph, query, readSnapshotDetails);
  if (specific?.conclusion === 'unknown' && query.intent === 'technology' && !nodes.some(node =>
    query.projects.includes(node.id) && node.technologies?.some(value => contains(query.claim, normalize(value))))) {
    return { ...localAnswer('unsupported', graph.revision), query: specific.query, conclusion: specific.conclusion };
  }
  if (specific) return specific;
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
  let claim;
  if (/\b(cv|resume|résumé|contact|reach|interests?|interested)\b|(?:developer|your|find).*(?:github profile|github$)/.test(q)) {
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
    claim = explicitlyNamed.length ? rules.featureClaim.exec(q)?.[1] : null;
    const skills = matches('skill');
    const categories = matches('category');
    topics = solo ? nodes.filter(node => node.kind === 'project' && node.ownership === 'solo')
      : explicitlyNamed.length ? explicitlyNamed
        : skills.some(node => node.id === 'ocr') && has('Android') ? skills.filter(node => node.id === 'ocr')
          : skills.length ? skills : categories;
    if (!topics.length && rules.followUp.test(q)) {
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
        if (architecture || claim) {
          add(topic.architecture);
          if (topic.technologies?.length) add('Technologies: ' + topic.technologies.slice(0, 10).join(', ') + '.');
        }
        if (testing) add(topic.verification);
        (topic.limitations ?? []).forEach((line, i) => {
          if (i === 0 || (limits && i < 4) || contains(normalize(line), claim)) add('Scope: ' + line);
        });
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
  if (claim && !facts.some(fact => contains(normalize(fact), claim))) return localAnswer('unsupported', graph.revision);
  if (!facts.length) {
    const scoped = topics.length || rules.portfolioSignals.test(q) || (context.length && rules.followUp.test(q));
    return localAnswer(scoped ? 'unsupported' : 'unrelated', graph.revision);
  }
  return {
    revision: graph.revision, mode: 'static', answer: facts.slice(0, 16).join('\n\n'),
    sourceIds: [...sourceIds].slice(0, 28), projects: [...projects.keys()].slice(0, 6),
    query: { intent: query.intent, property: query.property, type: query.type, subject: query.subject,
      projects: query.projects, technologies: query.technologies, contextual: query.contextual, ambiguous: query.ambiguous },
    conclusion: 'statement', direct: facts.slice(0, 1),
    topics: topics.map(topic => topic.id),
    suggestions: [...projects.values()].slice(0, 3).flatMap(project => limits
      ? ['What did the developer build in ' + project.name + '?']
      : ['What are the limitations of ' + project.name + '?', 'What technologies does ' + project.name + ' use?']).slice(0, 3)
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
  if (data?.revision !== graph.revision || !['graph', 'static', 'ai', 'local'].includes(data.mode)
    || (data.mode === 'local' && !Object.hasOwn(conversation.replies, data.kind) && data.kind !== 'concept')
    || typeof data.answer !== 'string' || !data.answer || data.answer.length > 10000
    || (data.format !== undefined && data.format !== 'markdown')
    || (data.direct !== undefined && (!strings(data.direct, 4, 2000) || !data.direct.every(text => data.answer.split('\n\n').includes(text))))
    || (data.explanation != null && (typeof data.explanation !== 'string' || !data.answer.split('\n\n').includes(data.explanation)))
    || !strings(data.sourceIds, 28, 100) || !data.sourceIds.every(id => allowed.has(id))
    || !strings(data.projects, 6, 80) || !data.projects.every(id => projects.has(id))
    || !strings(data.topics, 4, 80) || !data.topics.every(id => topics.has(id))
    || !strings(data.suggestions, 3, questionLimit)) throw new Error('Unexpected evidence response');
  return {
    ...data, projects: data.projects.map(id => projects.get(id)),
    sources: [...new Map(data.sourceIds.map(id => allowed.get(id)).map(item => [item.url, item])).values()]
  };
}

export async function loadDarkXAvailability(signal) {
  if (!endpoint) return 'static';
  try {
    const response = await fetch(endpoint + '/function/ask_darkx', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'omit',
      signal: AbortSignal.any([signal, AbortSignal.timeout(2200)]),
      body: JSON.stringify({ question: '', status_only: true })
    });
    if (response.ok) {
      const result = (await response.json())?.data?.result?.agent;
      if (['available', 'portfolio', 'unavailable'].includes(result)) return result;
    }
  } catch {
    signal.throwIfAborted();
  }
  return 'static';
}

export async function askDarkX(question, context, signal, allowAi, history = []) {
  signal.throwIfAborted();
  let intent = endpoint && allowAi ? null : classifyConversation(question);
  if (intent?.kind && !intent.concept) return { ...localAnswer(intent.kind), sources: [] };
  const graph = await loadSkillSnapshot();
  signal.throwIfAborted();
  if (endpoint && !intent?.kind) {
    try {
      const response = await fetch(endpoint + '/function/ask_darkx', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'omit',
        signal: AbortSignal.any([signal, AbortSignal.timeout(allowAi ? 16500 : 4500)]),
        body: JSON.stringify({ question, context, allow_ai: allowAi,
          ...(allowAi ? { consent: 'darkx-chat-v2', history } : {}) })
      });
      if (!response.ok) throw new Error('Jac unavailable');
      const envelope = await response.json();
      if (!envelope.ok) throw new Error('Jac unavailable');
      return resolveAnswer(envelope.data.result, graph);
    } catch {
      signal.throwIfAborted();
    }
  }
  intent ??= classifyConversation(question);
  if (!intent.kind) {
    const matches = name => new RegExp(routing[name], 'i').test(question);
    const named = matches('owner') || graph.nodes.some(node => node.kind === 'project'
      && (' ' + normalize(question) + ' ').includes(' ' + normalize(node.name) + ' '));
    const mixed = named && matches('educational') && matches('mixed');
    if (mixed || matches('hypothetical') && !matches('mixed') || (!named && !matches('reference') && matches('educational'))) {
      return resolveAnswer({ revision: graph.revision, mode: 'static', answer_kind: 'fallback', format: 'markdown',
        answer: 'The AI agent is temporarily unavailable. The static portfolio can answer questions about published projects and skills.',
        sourceIds: [], projects: [], topics: [], suggestions: [] }, graph);
    }
  }
  if (intent.kind) return intent.concept
    ? resolveAnswer(localAnswer(intent.kind, graph.revision, intent.concept), graph)
    : { ...localAnswer(intent.kind), sources: [] };
  return resolveAnswer(staticAnswer(graph, intent.question, context), graph);
}
