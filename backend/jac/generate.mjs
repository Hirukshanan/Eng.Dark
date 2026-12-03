import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'vite';
import { categories, skills, projectEvidence } from './curation.mjs';

const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' });
try {
  const { default: projects } = await server.ssrLoadModule('/src/data/projects.js');
  const { default: caseStudies } = await server.ssrLoadModule('/src/data/projectCaseStudies.js');
  const portfolio = projects.map(project => ({ ...project, caseStudy: caseStudies[project.id] }));
  const { default: profile } = await server.ssrLoadModule('/src/data/profile.js');
  const nodes = new Map();
  const edges = new Map();
  const put = node => {
    if (nodes.has(node.id)) assert.deepEqual(nodes.get(node.id), node);
    nodes.set(node.id, node);
  };
  const connect = (from, to, kind, classification = '') => {
    assert(nodes.has(from) && nodes.has(to), 'Edge has a missing endpoint');
    edges.set([from, to, kind].join('/'), { from, to, kind, classification });
  };
  for (const [id, [name, description]] of Object.entries(categories)) {
    put({ id, kind: 'category', name, description });
  }
  const engDark = {
    id: 'eng-dark', ownership: 'solo', title: 'Eng.Dark', description: 'Personal engineering portfolio and skill knowledge graph.',
    status: 'Portfolio', repository: 'https://github.com/Hirukshanan/Eng.Dark', route: '/skills',
    contributions: [{
      title: 'Neural Skill Network',
      description: 'Built native Jac graph queries, a static evidence snapshot and a React graph explorer.',
      links: [{ label: 'Neural Skill Network', url: '#/skills' }]
    }]
  };
  for (const project of [...portfolio, engDark]) {
    const metadata = projectEvidence[project.id] ?? {};
    put({
      ...metadata,
      ...(metadata.teamSize || metadata.collaborative ? { ownership: 'team' } : {}),
      id: project.id, kind: 'project', name: project.title, description: project.description,
      ...(project.ownership === 'solo' ? { ownership: 'solo', ...(project.features && { builtFeatures: project.features }) } : {}),
      overview: project.overview ?? project.description,
      ...(project.role && { role: project.role }),
      technologies: [...new Set([...Object.values(project.caseStudy?.stack ?? {}).flat().filter(value => typeof value === 'string'), ...(project.technologies ?? [])])],
      architecture: project.caseStudy?.architecture?.summary ?? '',
      verification: project.caseStudy?.verification?.summary ?? '',
      limitations: project.caseStudy?.limitations ?? [],
      features: (project.features ?? project.caseStudy?.features ?? []).map(({ title, description }) => ({ title, description })),
      status: project.status ?? 'Showcase', repository: project.repository, route: project.route ?? '/projects/' + project.id
    });
  }
  const byId = new Map([...portfolio, engDark].map(project => [project.id, project]));
  for (const [id, name, category, description, ...refs] of skills) {
    const declared = refs[0]?.classification;
    put({ id, kind: 'skill', name, description, classification: declared ?? (refs.length ? '' : 'Exploring') });
    connect(id, category, 'belongs-to');
    let project;
    for (const ref of (declared ? [] : refs)) {
      if (byId.has(ref)) {
        project = byId.get(ref);
        continue;
      }
      const isTeam = typeof ref === 'string' && ref.startsWith('team');
      const index = typeof ref === 'number' ? ref : isTeam && ref.includes(':') ? Number(ref.slice(5)) : null;
      const classification = isTeam ? 'Team technology' : index === null ? 'Practically applied' : 'Personally implemented';
      connect(id, project.id, 'applied-in', classification);
      const source = isTeam ? project.caseStudy?.teamContributions : project.caseStudy?.contributions ?? project.contributions;
      const entry = index === null ? {
        title: name,
        description: typeof ref === 'object' ? ref.description : description,
        links: [{ label: 'Project showcase', url: '#/projects/' + project.id }]
      } : source[index];
      assert(entry, 'Missing contribution for ' + project.id + ' / ' + ref);
      assert(!isTeam || index === null || entry.workTitle, 'Missing team work title for ' + project.id + ' / ' + ref);
      const contribution = project.id + '-' + (index === null ? id : ref);
      put({
        id: contribution, kind: 'contribution', name: entry.workTitle ?? entry.title,
        description: entry.description ?? entry.points.join(' '), classification
      });
      connect(project.id, contribution, 'has-contribution');
      connect(id, contribution, 'supported-by');
      for (const [i, { label, url }] of (entry.links ?? [{ label: entry.evidence, url: entry.url }]).entries()) {
        assert(/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+(?:\/[\w./-]+)?$|^#\/(?:skills|projects\/[\w-]+)$/.test(url), 'Unapproved evidence URL');
        const evidence = contribution + '-evidence-' + i;
        put({ id: evidence, kind: 'evidence', name: label, url, evidenceType: url.includes('/commit/') ? 'commit' : url.includes('/pull/') ? 'pull request' : 'portfolio' });
        connect(contribution, evidence, 'demonstrated-by');
      }
    }
  }
  const path = 'public/skill-network.json';
  const graph = {
    nodes: [...nodes.values()], edges: [...edges.values()],
    assistant: {
      profile: { name: profile.name, role: profile.role, university: profile.university, degree: profile.degree, openToWork: profile.openToWork === true, availability: profile.availabilityLabel, interests: profile.interests, github: profile.social.github, cvAvailable: Boolean(profile.cvPath) },
      aliases: {
        'riven': ['retailer isolation'], 'veil-of-veyra': ['veyra', 'chapter i'], 'cpp': ['c plus plus', 'cplusplus'], 'csharp': ['c sharp'], 'jac': ['jaclang', 'jac programming language'],
        'taskflow-pro': ['taskflow', 'task flow'], 'fpga-pong': ['pong', 'ball engine'], 'eng-dark': ['engdark', 'portfolio graph'],
        'backend': ['server side', 'backend experience', 'backend development'], 'mobile': ['mobile development', 'mobile experience'],
        'networking': ['networking experience', 'concurrency'], 'frontend': ['frontend experience', 'frontend development'],
        'docker': ['docker', 'dockerfiles', 'containerization', 'containers'], 'ocr': ['ocr', 'receipt scanning', 'text recognition'],
        'auction': ['competing bids', 'concurrent bids', 'concurrent bidding', 'atomic bidding'],
        'auth': ['sign in', 'login', 'session authentication'], 'isolation': ['tenant isolation', 'data scoping'],
        'verilog': ['rtl'], 'postgresql': ['postgres'], 'vue': ['vue js', 'vuejs'], 'ci': ['ci cd', 'automated testing']
      }
    }
  };
  const revision = parseInt(createHash('sha256').update(JSON.stringify(graph)).digest('hex').slice(0, 12), 16);
  const snapshot = JSON.stringify({ revision, ...graph }, null, 2) + '\n';
  if (process.argv.includes('--check')) assert.equal(await readFile(path, 'utf8'), snapshot, 'Regenerate the skill snapshot');
  else await writeFile(path, snapshot);
  console.log(nodes.size + ' nodes, ' + edges.size + ' relationships');
} finally {
  await server.close();
}
