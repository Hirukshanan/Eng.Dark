import spec from '../../backend/jac/darkx_intents.json';

const rules = Object.fromEntries(Object.entries(spec).filter(([, value]) => typeof value === 'string')
  .map(([key, value]) => [key, new RegExp(value)]));
const intents = spec.details.map(([key, pattern]) => [key, new RegExp(pattern)]);
const properties = Object.entries(spec.propertyAliases).map(([key, pattern]) => [key, new RegExp(pattern)]);
const unknown = 'The published evidence does not establish that.';
const labels = { 'Personally implemented': 'Implemented by the developer', 'Team technology': 'Team work', 'Practically applied': 'Applied in the project' };
export const normalize = value => value.toLowerCase().match(/c\+\+|c#|[\p{L}\p{N}]+/gu)?.join(' ') ?? '';
const contains = (text, phrase) => Boolean(phrase) && (' ' + text + ' ').includes(' ' + phrase + ' ');

function distanceOne(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  if (a.length === b.length) {
    const differences = [...a].map((char, i) => char === b[i] ? -1 : i).filter(i => i >= 0);
    const [i, j] = differences;
    return differences.length === 1 || differences.length === 2 && j === i + 1 && a[i] === b[j] && a[j] === b[i];
  }
  const [short, long] = a.length < b.length ? [a, b] : [b, a];
  return [...long].some((_, i) => short === long.slice(0, i) + long.slice(i + 1));
}

export function interpret(q, context, nodes, aliases, fallback) {
  q = q.split(' ').map(word => Object.hasOwn(spec.spelling, word) ? spec.spelling[word] : word).join(' ');
  const projects = nodes.filter(row => row.kind === 'project');
  const matches = row => [row.name, ...(aliases[row.id] ?? [])].some(name => contains(q, normalize(name)));
  let explicit = projects.filter(matches).map(row => row.id);
  const technologies = nodes.filter(row => row.kind === 'skill' && matches(row)).map(row => row.id);
  const skillScope = technologies.length || nodes.some(row => row.kind === 'category' && matches(row));
  if (!explicit.length && (rules.owner.test(q) || /\b(?:project|game|app|compare|about)\b/.test(q))) {
    const words = q.split(' ');
    const fuzzy = projects.filter(row => {
      const parts = normalize(row.name).split(' ');
      return words.some((_, i) => {
        if (i + parts.length > words.length) return false;
        const differences = parts.map((part, j) => [words[i + j], part]).filter(([a, b]) => a !== b);
        if (differences.length !== 1) return false;
        const [[a, b]] = differences;
        return Math.min(a.length, b.length) >= 5 && a[0] === b[0] && distanceOne(a, b);
      });
    });
    if (fuzzy.length === 1) explicit = [fuzzy[0].id];
  }
  const property = properties.find(([, pattern]) => pattern.test(q))?.[0];
  let intent = intents.find(([, pattern]) => pattern.test(q))?.[0];
  const boolean = rules.boolean.test(q);
  const individual = rules.individual.test(q);
  const follow = rules.follow.test(q);
  if (rules.listing.test(q) && individual) intent = 'solo';
  if (property) intent = 'implementation';
  const linked = context.filter(id => projects.some(project => project.id === id));
  const useContext = !explicit.length && linked.length > 0 && (follow || rules.titleAsk.test(q)
    || ['role', 'contribution', 'completion', 'ownership', 'limitations', 'architecture', 'testing'].includes(intent));
  let chosen = explicit.length ? explicit : useContext ? linked : [];
  if (!chosen.length && q.includes('game engine') && rules.titleAsk.test(q)) {
    const engines = projects.filter(row => row.gameEngine);
    if (engines.length === 1) {
      chosen = [engines[0].id];
      intent = 'technology';
    }
  }
  let ambiguous = explicit.length > 4 || intent === 'comparison' && chosen.length < 2
    || useContext && linked.length > 1 && intent !== 'comparison'
    || !chosen.length && (['ownership', 'role', 'completion', 'deployment'].includes(intent) && (!technologies.length || follow)
      || follow && ['technology', 'contribution', 'implementation'].includes(intent) || rules.titleAsk.test(q) && !technologies.length);
  if (['education', 'availability', 'contact', 'interests', 'cv'].includes(fallback) && !chosen.length && intent !== 'professional') {
    intent = fallback;
    ambiguous = false;
  }
  const generic = /^(?:(?:please )?(?:tell me about|explain|describe|overview of|show me|and what about)\b)/.test(q);
  const exactProject = projects.some(row => [row.name, ...(aliases[row.id] ?? [])].some(name => q === normalize(name)));
  if (chosen.length && !intent) intent = generic || exactProject ? 'overview' : 'unsupported';
  if (chosen.length > 1 && ['overview', 'purpose'].includes(intent)) intent = 'multi';
  if (!chosen.length && !ambiguous && !['professional', 'comparison', 'solo', 'education', 'availability', 'contact', 'interests', 'cv'].includes(intent)) {
    intent = skillScope ? 'skill' : fallback;
  }
  if (intent === 'solo') chosen = projects.filter(row => row.ownership === 'solo').map(row => row.id);
  const subject = rules.identityUnknown.test(q) && !/\b(?:hirukshanan|logachandran)\b/.test(q) ? 'other'
    : rules.owner.test(q) || ['ownership', 'role', 'contribution', 'professional'].includes(intent) ? 'owner' : 'project';
  return {
    intent, property: property || spec.properties[intent] || intent,
    type: boolean ? 'boolean' : ['solo', 'comparison', 'multi'].includes(intent) ? 'list' : 'explanation',
    subject, projects: chosen.slice(0, 4), technologies: technologies.slice(0, 6), contextual: Boolean(useContext),
    ambiguous: Boolean(ambiguous), individual,
    technology_group: /\bengine\b/.test(q) ? 'engine' : /\blanguages?\b/.test(q) ? 'language' : '',
    negated: /\b(?:not|never|didn t|doesn t|isn t|wasn t|hasn t|aren t)\b/.test(q), claim: q,
    tech_aliases: technologies.flatMap(id => (aliases[id] ?? []).map(normalize))
  };
}

export function publicQuery(query) {
  const { intent, property, type, subject, projects, technologies, contextual, ambiguous } = query;
  return { intent, property, type, subject, projects, technologies, contextual, ambiguous };
}

function projectAnswer(query, context, profile) {
  const { focus } = context;
  const { name, id, role, ownership, teamSize, limitations: limits = [] } = focus;
  const { intent, property, claim, subject } = query;
  const boolean = query.type === 'boolean';
  const source = 'project:' + id;
  const caveats = [];
  const details = [];
  let conclusion = 'statement';
  let text = '';
  let technologies = [...new Set([...(focus.languages ?? []), ...(focus.technologies ?? []), ...context.skills.map(row => row.skill.name)])];
  const stop = new Set(['project', 'developer', 'development', 'implemented', 'built', 'using', 'what', 'does', 'with', 'role', 'work']);
  const words = new Set(claim.split(' ').filter(word => word.length > 2 && !stop.has(word)));
  const score = value => [...new Set(normalize(value).split(' '))].filter(word => words.has(word)).length;
  const ranked = [...context.contributions].sort((a, b) => score(b.contribution.name + ' ' + b.contribution.description)
      - score(a.contribution.name + ' ' + a.contribution.description));
  const evidence = (value, ids = []) => ({ text: value, sources: [...new Set([source, ...ids])] });
  const contribution = ({ contribution: item, evidence: links }) => evidence(
    (labels[item.classification] ?? item.classification) + ' — ' + item.name + ': ' + item.description, links.map(link => link.id));
  if (intent === 'ownership') {
    const qualified = boolean && /\b(?:for|at|with) (?!a team\b|other (?:people|developers)\b).+/.test(claim);
    if (subject === 'other' || !ownership || qualified) conclusion = 'unknown';
    else if (ownership === 'solo') {
      conclusion = boolean ? (/\b(?:team project|collaborative|team effort)\b/.test(claim) ? 'no' : 'yes') : 'statement';
      text = name + ' is an individual project developed by ' + profile.name.split(' ').at(-1) + '.';
      if (focus.gameEngine) text += ' It uses ' + [focus.gameEngine, ...focus.technologies.filter(value => spec.languages.includes(normalize(value)))].join(' and ') + '.';
      else if (focus.description) details.push(evidence(focus.description));
    } else {
      conclusion = boolean ? query.individual ? 'no' : role || /\b(?:team project|collaborative|team effort)\b/.test(claim) ? 'yes' : 'unknown' : 'statement';
      text = name + ' is ' + (teamSize ? 'a ' + teamSize + '-member collaborative project.' : 'a collaborative project.');
      if (role) text += ' Hirukshanan’s documented role is ' + role + '.';
    }
  } else if (intent === 'role') {
    if (role) {
      text = boolean ? 'The documented role on ' + name + ' is ' + role + '.' : 'Hirukshanan’s role on ' + name + ' is ' + role + '.';
      if (boolean) {
        const requested = /\b(?:the|a|an) (.+?)(?: (?:on|for|in) .+)?$/.exec(claim);
        conclusion = subject !== 'other' && requested?.[1] === normalize(role) ? 'yes' : 'unknown';
      }
    } else if (ownership === 'solo') text = 'Hirukshanan developed ' + name + ' as a solo project.';
    const own = ranked.find(row => row.contribution.classification === 'Personally implemented');
    if (own) details.push(contribution(own));
  } else if (intent === 'contribution') {
    let selected = ranked;
    if (boolean) {
      const terms = new Set(context.skills.filter(row => query.technologies.includes(row.skill.id))
        .flatMap(row => normalize(row.skill.name).split(' ')).filter(word => word.length > 2 && contains(claim, word)));
      selected = ranked.filter(row => normalize(row.contribution.name + ' ' + row.contribution.description).split(' ').some(word => terms.has(word)));
      const own = selected.find(row => row.contribution.classification === 'Personally implemented');
      const team = selected.find(row => row.contribution.classification === 'Team technology');
      if (subject === 'other') conclusion = 'unknown';
      else if (own && !/\band\b/.test(claim)) {
        conclusion = 'yes';
        text = own.contribution.name + '. ' + own.contribution.description;
      } else if (team && /\bteammate\b/i.test(team.contribution.description)) {
        conclusion = 'no';
        text = team.contribution.description;
        const other = ranked.find(row => row.contribution.classification === 'Personally implemented');
        if (other) details.push(contribution(other));
      } else conclusion = 'unknown';
    } else {
      let own = ranked.filter(row => row.contribution.classification === 'Personally implemented');
      if (!own.length && ownership === 'solo') own = ranked;
      if (own.length) {
        text = 'Hirukshanan’s work on ' + name + ' includes ' + own.slice(0, 3).map(row => row.contribution.name).join(', ') + '.';
        selected = own;
        if (role) details.push(evidence('Role: ' + role + '.'));
      } else if (role) text = 'Hirukshanan’s documented role on ' + name + ' is ' + role + '.';
    }
    details.push(...selected.slice(0, 4).map(contribution));
  } else if (intent === 'technology') {
    if (query.technology_group === 'engine') technologies = focus.gameEngine ? [focus.gameEngine] : [];
    if (query.technology_group === 'language') technologies = technologies.filter(value => spec.languages.includes(normalize(value).split(' ')[0]));
    if (boolean) {
      const claimTerm = /^(?:does|did|has)\b.*?\b(?:use[sd]?|support(?:s|ed)?) (?:an? |the )?(.+?)(?: (?:yet|in .+|for .+|with .+))?$/.exec(claim)?.[1];
      const matched = technologies.filter(value => claimTerm && (contains(normalize(value), claimTerm)
        || context.skills.some(({skill}) => skill.name === value && query.technologies.includes(skill.id)
          && (claimTerm.split(' ').length === 1 || query.tech_aliases.includes(claimTerm)))));
      if (matched.length) {
        conclusion = 'yes';
        text = name + ' uses ' + matched.slice(0, 4).join(', ') + '.';
      } else conclusion = 'unknown';
    } else if (technologies.length) text = name + ' uses ' + technologies.slice(0, 10).join(', ') + '.';
  } else if (focus.properties?.[property]) {
    const assertion = focus.properties[property];
    conclusion = boolean ? assertion.conclusion : 'statement';
    text = assertion.text;
  } else if (intent === 'completion') {
    conclusion = boolean ? ({ ongoing: 'no', prototype: 'no', partial: 'partially' }[focus.development] ?? 'unknown') : 'statement';
    text = focus.development === 'ongoing' ? name + ' is ' + focus.status.toLowerCase() + '.' : name + ' status: ' + focus.status + '.';
  } else if (intent === 'deployment') {
    if (focus.deployment === 'live') {
      const asksWhoOrWhere = subject === 'owner' || /\b(?:on|to)\b/.test(claim);
      conclusion = boolean ? asksWhoOrWhere ? 'unknown' : 'yes' : 'statement';
      text = name + ' has a live public website.';
    } else {
      conclusion = boolean ? 'unknown' : 'statement';
      if (focus.deployment === 'unverified') text = id === 'fpga-pong'
        ? 'Physical FPGA deployment remains unverified.' : 'Public deployment of ' + name + ' remains unverified.';
    }
    caveats.push(...limits.filter(line => /deploy|hardware|physical|production/i.test(line)).map(line => evidence('Scope: ' + line)));
  } else if (intent === 'testing') {
    text = focus.verification;
    if (boolean) conclusion = 'unknown';
  } else if (intent === 'limitations') {
    text = limits[0];
    caveats.push(...limits.slice(1, 4).map(line => evidence('Scope: ' + line)));
  } else if (intent === 'architecture') {
    text = focus.architecture;
    if (claim.includes('concurrent') || claim.includes('bids')) details.push(...ranked.filter(row => row.contribution.classification === 'Team technology').map(contribution));
  } else if (intent === 'implementation' && property === 'implementation') {
    const features = [...focus.features].sort((a, b) => score(b.title + ' ' + b.description) - score(a.title + ' ' + a.description));
    if (features.length && !boolean) {
      text = features[0].description;
      details.push(...features.slice(1, 3).map(feature => evidence(feature.title + ': ' + feature.description)));
    }
  } else if (['overview', 'purpose', 'multi', 'comparison'].includes(intent)) {
    text = name + ': ' + focus.description;
    if (['comparison', 'multi'].includes(intent)) text += ' Status: ' + focus.status + '.';
    else if (role && intent === 'overview') text += ' Role: ' + role + '.';
  }
  if (query.negated || conclusion === 'unknown' || !text) {
    text = unknown + (text && !query.negated ? ' ' + text : '');
    conclusion = 'unknown';
  } else if (conclusion !== 'statement') text = ({ yes: 'Yes.', no: 'No.', partially: 'Partially.' })[conclusion] + ' ' + text;
  if (limits.length && !['ownership', 'limitations', 'comparison', 'multi'].includes(intent)
    && !caveats.some(fact => fact.text === 'Scope: ' + limits[0]) && !text.includes(limits[0])) caveats.unshift(evidence('Scope: ' + limits[0]));
  if (boolean && intent === 'contribution') {
    caveats.push(...limits.filter(line => score(line) > 0 && !caveats.some(fact => fact.text === 'Scope: ' + line))
      .map(line => evidence('Scope: ' + line)));
  }
  if (limits.length && ['comparison', 'multi'].includes(intent)) caveats.push(evidence('Scope: ' + name + '. ' + limits[0]));
  if (intent === 'architecture' && role) details.push(evidence('Role: ' + role + '.'));
  const direct = evidence(text, intent === 'contribution' ? details[0]?.sources : []);
  return { direct, facts: [...details.slice(0, 4), ...caveats.slice(0, 4)], conclusion };
}

export function specificAnswer(graph, query, readDetails) {
  const { profile } = graph.assistant;
  let facts = [], direct = [], suggestions = [], projects = query.projects, conclusion = 'statement';
  if (query.ambiguous) {
    direct = [{ text: query.intent === 'comparison' ? 'Which projects would you like to compare?' :
      'Which portfolio project are you asking about?', sources: [] }];
    projects = [];
    conclusion = 'clarify';
  } else if (query.intent === 'professional') {
    const interest = profile.interests.find(value => contains(query.claim, normalize(value))
      || value === 'Cybersecurity' && /\bsoc analyst\b/.test(query.claim));
    direct = [{ text: 'The published portfolio does not establish professional ' + (interest ? interest.toLowerCase() + ' ' : '') +
      'experience.' + (interest ? ' ' + interest + ' is listed as an engineering interest.' : ''), sources: ['profile', 'contact'] }];
    projects = [];
    conclusion = 'unknown';
  } else if (query.intent === 'solo') {
    direct = [{ text: 'Solo projects: ' + graph.nodes.filter(row => projects.includes(row.id)).map(row => row.name).join(', ') + '.',
      sources: projects.map(id => 'project:' + id) }];
  } else if (query.projects.length) {
    const rows = projects.map(id => projectAnswer(query, readDetails(graph, graph.nodes.find(row => row.id === id)), profile));
    direct = rows.map(row => row.direct);
    facts = rows.flatMap(row => row.facts);
    conclusion = rows.length === 1 ? rows[0].conclusion : 'statement';
    suggestions = projects.flatMap(id => {
      const title = graph.nodes.find(row => row.id === id).name;
      return [query.intent === 'limitations' ? 'What did the developer build in ' + title + '?' : 'What are the limitations of ' + title + '?',
        'What technologies does ' + title + ' use?'];
    }).slice(0, 3);
  } else return null;
  const answer = [...direct, ...facts];
  return {
    revision: graph.revision, mode: 'static', query: publicQuery(query), conclusion,
    direct: direct.map(row => row.text), answer: answer.map(row => row.text).join('\n\n'),
    sourceIds: [...new Set(answer.flatMap(row => row.sources))].slice(0, 28), projects,
    topics: projects, suggestions
  };
}
