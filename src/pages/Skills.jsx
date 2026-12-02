import { lazy, Suspense, useEffect, useId, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, Code2, Coffee, Compass, Cpu, Database, FileCode, Gamepad2, KeyRound, Network, PanelsTopLeft, ScanText, Search, ShieldCheck, Smartphone, Workflow, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { loadLiveDetails, loadLiveGraph, loadSkillSnapshot, readSnapshotDetails } from '../lib/skillNetwork';
import './Skills.css';

const SkillGraph = lazy(() => import('../components/SkillGraph'));

function EvidenceLink({ node }) {
  if (/^#\/(skills|projects\/[a-z0-9-]+)$/.test(node.url)) {
    return <Link to={node.url.slice(1)}>{node.name}</Link>;
  }
  if (!/^https:\/\/github\.com\/[a-z0-9._/-]+$/i.test(node.url)) return null;
  return <a href={node.url} target="_blank" rel="noreferrer">{node.name} <ArrowUpRight size={14} /></a>;
}

function ProjectLink({ project }) {
  return <Link to={project.route}>View {project.name} <ArrowUpRight size={14} /></Link>;
}

function splitSkillEvidence(details) {
  const appliedNames = new Set(details?.skills?.filter(row => row.classification === 'Practically applied').map(row => row.skill.name));
  const applied = new Map();
  const contributions = [];
  for (const row of details?.contributions ?? []) {
    if (row.contribution.classification === 'Practically applied' && appliedNames.has(row.contribution.name)) {
      applied.set(row.contribution.name, row);
    } else {
      contributions.push(row);
    }
  }
  return { applied, contributions };
}

function EvidenceDetails({ row }) {
  return (
    <>
      <p>{row.contribution.description}</p>
      {!!row.evidence.length && <ul>{row.evidence.map(item => <li key={item.id}><EvidenceLink node={item} /></li>)}</ul>}
    </>
  );
}

function BuiltFeatures({ features }) {
  return features?.map(({ title, description }) => (
    <details key={title} className="skill-contribution-disclosure">
      <summary>{title}</summary>
      <p>{description}</p>
    </details>
  ));
}

function ProfessionalInspector({ node, details, source, select, clear, ownerProjects }) {
  const dialog = useRef(null);
  const closeButton = useRef(null);
  const body = useRef(null);
  const titleId = useId();
  const { applied, contributions } = splitSkillEvidence(details);
  const projectGroups = node.kind === 'project'
    ? [{ project: node, rows: contributions }]
    : (details?.projects ?? []).map(({ project, classification }) => ({
      project, classification, rows: contributions.filter(row => ownerProjects.get(row.contribution.id) === project.id)
    }));
  const otherRows = node.kind === 'skill' ? contributions.filter(row => !projectGroups.some(({ rows }) => rows.includes(row))) : [];

  useEffect(() => {
    const element = dialog.current;
    if (!element.open) element.showModal();
  }, []);

  useEffect(() => {
    body.current.scrollTop = 0;
    closeButton.current.focus({ preventScroll: true });
  }, [node.id]);

  function renderRows(rows) {
    return rows.map(row => (
      <details className="skill-contribution-disclosure" key={row.contribution.id}>
        <summary>{row.contribution.name}</summary>
        <EvidenceDetails row={row} />
      </details>
    ));
  }

  return (
    <dialog ref={dialog} className="skill-evidence-dialog" aria-labelledby={titleId} onClose={clear}
      onClick={event => { if (event.target === event.currentTarget) dialog.current.close(); }}>
      <div className="skill-dialog-panel">
        <header className="skill-dialog-heading">
          <div>
            <p className="skill-quiet">{node.kind === 'project' ? 'Project evidence' : 'Skill evidence'}</p>
            <h2 id={titleId}>{node.name}</h2>
          </div>
          <button type="button" ref={closeButton} aria-label="Close evidence" onClick={() => dialog.current.close()}><X size={19} aria-hidden="true" /></button>
        </header>
        <div ref={body} className="skill-dialog-body">
          <p className="skill-dialog-description">{node.description}</p>
          {node.classification && <span className="skill-badge">{node.classification}</span>}
          {node.kind === 'project' && <div className="skill-inspector-project"><span>{node.status}</span><ProjectLink project={node} /></div>}
          <p className="skill-quiet" role="status">{source}</p>
          {node.kind === 'skill' && details && !details.projects?.length && <p>No project evidence is currently published for this skill.</p>}
          {!!details?.skills?.length && (
            <details className="skill-dialog-section">
              <summary>Applied skills</summary>
              <ul className="skill-linked-items">
                {details.skills.map(({ skill, classification }) => (
                  <li key={skill.id}>
                    <button type="button" onClick={() => select(skill)}>{skill.name}</button>
                    <span className="skill-badge">{classification}</span>
                    {applied.has(skill.name) && <EvidenceDetails row={applied.get(skill.name)} />}
                  </li>
                ))}
              </ul>
            </details>
          )}
          {projectGroups.map(({ project, classification, rows }) => (
            <section className="skill-dialog-section" key={project.id}>
              {node.kind === 'skill' && (
                <div className="skill-dialog-project">
                  <h3>{project.name}</h3><ProjectLink project={project} />
                  <span className="skill-badge">{classification}</span>
                </div>
              )}
              {project.ownership === 'solo' && !!node.builtFeatures?.length && <>
                <h3>What I built</h3>
                <BuiltFeatures features={node.builtFeatures} />
              </>}
              {groupByAttribution(rows, row => row.contribution.classification).map(([label, entries]) => {
                const heading = label === 'Team technology' ? 'Team contributions'
                  : label === 'Practically applied' ? 'Applied in this project'
                    : project.ownership === 'solo' ? 'What I built' : 'My contributions';
                return <div className="skill-dialog-work" key={label}><h4>{heading}</h4>{renderRows(entries)}</div>;
              })}
            </section>
          ))}
          {!!otherRows.length && <section className="skill-dialog-section"><h3>Additional evidence</h3>{renderRows(otherRows)}</section>}
          {!!details?.related?.length && (
            <details className="skill-dialog-section">
              <summary>Related skills</summary>
              <div className="skill-inspector-tags">
                {details.related.map(skill => <button type="button" key={skill.id} onClick={() => select(skill)}>{skill.name}</button>)}
              </div>
            </details>
          )}
        </div>
      </div>
    </dialog>
  );
}

// Brand masks are from Simple Icons 15.0.0.
const brands = {
  typescript: 'typescript', kotlin: 'kotlin', react: 'react', vue: 'vuedotjs', postgresql: 'postgresql',
  mongodb: 'mongodb', docker: 'docker', godot: 'godotengine', android: 'android', jenkins: 'jenkins',
  vite: 'vite', tailwind: 'tailwindcss', cpp: 'cplusplus'
};
const categoryIcons = {
  languages: Code2, frontend: PanelsTopLeft, backend: Database, networking: Network, mobile: Smartphone,
  devops: Workflow, digital: Cpu, games: Gamepad2, graphs: Network, interests: Compass
};
const conceptIcons = { java: Coffee, swing: Coffee, auth: KeyRound, isolation: ShieldCheck, cybersecurity: ShieldCheck, ocr: ScanText, parsing: FileCode };

function TechnologyIcon({ skill, category }) {
  const brand = brands[skill.id];
  const Icon = conceptIcons[skill.id] ?? categoryIcons[category];
  return (
    <span className="skill-tech-icon" aria-hidden="true">
      {brand ? <span className="skill-brand" style={{ '--skill-logo': `url(${new URL(import.meta.env.BASE_URL + 'skill-icons/' + brand + '.svg', document.baseURI).href})` }} />
        : skill.id === 'csharp' || skill.id === 'jac' ? <b>{skill.name}</b> : <Icon size={19} />}
    </span>
  );
}

function groupByAttribution(rows, getLabel) {
  const groups = new Map();
  for (const row of rows) {
    const label = getLabel(row);
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label).push(row);
  }
  return [...groups];
}

function ExperienceInspector({ node, details, source, select, clear, open }) {
  const scroll = useRef(null);
  useEffect(() => {
    if (scroll.current) scroll.current.scrollTop = 0;
  }, [node?.id]);

  const skills = groupByAttribution(details?.skills ?? [], row => row.classification);
  const { applied, contributions: contributionRows } = splitSkillEvidence(details);
  const contributions = groupByAttribution(contributionRows, row => row.contribution.classification);
  const evidence = new Map(details?.contributions.flatMap(row => row.evidence.map(item => [item.url, item])));
  const solo = node?.ownership === 'solo';

  return (
    <aside id="skill-experience-evidence" className="skill-inspector skill-inspector--experience"
      aria-label="Evidence inspector" hidden={!open}>
      <header className="skill-inspector-heading">
        <h2>Evidence inspector</h2>
        {node && <button type="button" onClick={clear}>Clear selection</button>}
      </header>
      <div ref={scroll} className="skill-inspector-scroll" tabIndex={0} role="region" aria-label="Selected node evidence">
        {node ? (
          <div key={node.id}>
            <h3 className="skill-inspector-node">{node.name}</h3>
            <p>{node.description}</p>
            {node.kind === 'project' && <div className="skill-inspector-project"><span>{node.status}</span><ProjectLink project={node} /></div>}
            {node.classification && <span className="skill-badge">{node.classification}</span>}
            {details && (
              <>
                <p className="skill-quiet" role="status">{source}</p>
                {!!details.projects?.length && <section className="skill-inspector-section">
                  <h4>Connected projects</h4>
                  <ul className="skill-linked-items">
                    {details.projects.map(({ project, classification }) => (
                      <li key={project.id}><ProjectLink project={project} /><span className="skill-badge">{classification}</span></li>
                    ))}
                  </ul>
                </section>}
                {!!skills.length && <details className="skill-inspector-section">
                  <summary>Applied skills <span>{details.skills.length}</span></summary>
                  {skills.map(([label, rows]) => (
                    <div key={label} className="skill-attribution">
                      <h4>{label}</h4>
                      <div className="skill-inspector-tags">
                        {rows.filter(({ skill }) => !applied.has(skill.name)).map(({ skill }) => (
                          <button key={skill.id} type="button" onClick={() => select(skill)}>{skill.name}</button>
                        ))}
                      </div>
                      {rows.filter(({ skill }) => applied.has(skill.name)).map(({ skill }) => (
                        <details key={skill.id} className="skill-contribution-disclosure">
                          <summary>{skill.name}</summary>
                          <EvidenceDetails row={applied.get(skill.name)} />
                          <div className="skill-inspector-tags">
                            <button type="button" onClick={() => select(skill)}>Explore {skill.name}</button>
                          </div>
                        </details>
                      ))}
                    </div>
                  ))}
                </details>}
                {(!!contributions.length || !!node.builtFeatures?.length) && <section className="skill-inspector-section">
                  <h4>{solo ? 'What I built' : node.kind === 'project' ? 'Contributions' : 'Project evidence'}</h4>
                  <BuiltFeatures features={node.builtFeatures} />
                  {contributions.map(([label, rows]) => (
                    <div key={label} className="skill-attribution">
                      <h5>{label}</h5>
                      {rows.map(row => (
                        <details className="skill-contribution-disclosure" key={row.contribution.id}>
                          <summary>{row.contribution.name}</summary>
                          <EvidenceDetails row={row} />
                        </details>
                      ))}
                    </div>
                  ))}
                </section>}
                {!!evidence.size && <details className="skill-inspector-section">
                  <summary>Supporting evidence <span>{evidence.size}</span></summary>
                  <ul>{[...evidence.values()].map(item => <li key={item.url}><EvidenceLink node={item} /></li>)}</ul>
                </details>}
                {!!details.related?.length && <details className="skill-inspector-section">
                  <summary>Related skills <span>{details.related.length}</span></summary>
                  <div className="skill-inspector-tags">
                    {details.related.map(skill => <button type="button" key={skill.id} onClick={() => select(skill)}>{skill.name}</button>)}
                  </div>
                </details>}
                {node.kind === 'skill' && !details.projects?.length && <p>No project evidence is currently published for this skill.</p>}
              </>
            )}
          </div>
        ) : <p>Select a category, skill or project to explore its evidence.</p>}
      </div>
    </aside>
  );
}

export default function Skills({ mode }) {
  const experience = mode === 'experience';
  const [snapshot, setSnapshot] = useState(null);
  const [live, setLive] = useState(null);
  const [snapshotError, setSnapshotError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [liveStatus, setLiveStatus] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const [focusMode, setFocusMode] = useState('skills');
  const [selection, setSelection] = useState(null);
  const [response, setResponse] = useState(null);
  const [requestPending, setRequestPending] = useState(false);
  const workspace = useRef(null);
  const skillTrigger = useRef(null);
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const syncFullscreen = () => setFullscreen(document.fullscreenElement === workspace.current);
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => document.removeEventListener('fullscreenchange', syncFullscreen);
  }, []);

  async function toggleExpanded() {
    if (fullscreen) {
      await document.exitFullscreen();
    } else if (expanded) {
      setExpanded(false);
    } else {
      try {
        if (!workspace.current.requestFullscreen) {
          setExpanded(true);
          return;
        }
        await workspace.current.requestFullscreen();
      } catch {
        setExpanded(true);
      }
    }
  }

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    loadSkillSnapshot().then(async graph => {
      if (!active) return;
      setSnapshot(graph);
      try {
        const current = await loadLiveGraph(graph.revision, controller.signal);
        if (active) {
          setLive(current);
          setLiveStatus(current ? 'Live Jac API' : 'Static evidence snapshot');
        }
      } catch {
        if (active) setLiveStatus('Static evidence snapshot · Jac API unavailable');
      }
    }).catch(() => {
      if (active) setSnapshotError(true);
    });
    return () => { active = false; controller.abort(); };
  }, [retry]);

  useEffect(() => {
    if (!selection || selection.kind === 'category' || !live) return;
    const controller = new AbortController();
    loadLiveDetails(selection, live.revision, controller.signal).then(data => {
      if (!controller.signal.aborted) setResponse({ selection, data });
    }).catch(() => {
      if (!controller.signal.aborted) setResponse({ selection, data: null });
    }).finally(() => {
      if (!controller.signal.aborted) setRequestPending(false);
    });
    return () => controller.abort();
  }, [selection, live]);

  function select(node) {
    if (node.id === selection?.id) return;
    if (node.kind === 'category') setCategory(node.id);
    if (node.kind === 'skill' && category && !snapshot.edges.some(edge => edge.from === node.id && edge.to === category)) setCategory('');
    setRequestPending(Boolean(live) && node.kind !== 'category');
    setSelection(node);
  }

  function reset() {
    setSelection(null);
    setCategory('');
    setQuery('');
  }

  const graph = live ?? snapshot;
  const nodes = graph?.nodes ?? [];
  const edges = graph?.edges ?? [];
  const categories = nodes.filter(node => node.kind === 'category');
  const projects = nodes.filter(node => node.kind === 'project');
  const projectEdges = edges.filter(edge => edge.kind === 'applied-in');
  const getProjects = id => projects.filter(project => projectEdges.some(edge => edge.from === id && edge.to === project.id));
  const ownerProjects = new Map(snapshot?.edges.filter(edge => edge.kind === 'has-contribution').map(edge => [edge.to, edge.from]));
  const term = query.trim().toLowerCase();
  const categoryFor = id => categories.find(node => edges.some(edge => edge.kind === 'belongs-to' && edge.from === id && edge.to === node.id));
  const skills = nodes.filter(node => {
    if (node.kind !== 'skill') return false;
    const group = categoryFor(node.id);
    return (!category || category === group?.id) && (!term || node.name.toLowerCase().includes(term)
      || group?.name.toLowerCase().includes(term) || getProjects(node.id).some(project => project.name.toLowerCase().includes(term)));
  });
  const visibleProjectIds = new Set(projectEdges.filter(edge => skills.some(skill => skill.id === edge.from)).map(edge => edge.to));
  const filteredProjects = category || term ? projects.filter(project => visibleProjectIds.has(project.id)) : projects;
  const projectSelected = selection?.kind === 'project';
  const skillSelected = selection?.kind === 'skill';
  const hub = selection ?? categories.find(group => group.id === category);
  let neighbors = focusMode === 'projects' && !category ? filteredProjects : skills;
  if (projectSelected) neighbors = skills.filter(skill => projectEdges.some(edge => edge.from === skill.id && edge.to === selection.id));
  if (skillSelected) neighbors = getProjects(selection.id);
  const cluster = { nodes: categories };
  const projectCluster = { nodes: projects };
  const groups = focusMode === 'projects' ? [projectCluster, cluster] : [cluster, projectCluster];

  const isOverview = !selection && !category && !term;
  const overviewLinks = new Map();
  if (isOverview) {
    for (const edge of projectEdges) {
      const group = categoryFor(edge.from);
      if (group) overviewLinks.set(group.id + '/' + edge.to, { from: group.id, to: edge.to, kind: 'shared-evidence' });
    }
  }
  const selected = selection && selection.kind !== 'category';
  const currentResponse = response?.selection === selection ? response.data : null;
  const details = selected ? currentResponse ?? readSnapshotDetails(snapshot, selection) : null;
  const detailStatus = currentResponse ? 'Evidence from live Jac traversal'
    : live && requestPending ? 'Loading Jac evidence · showing static snapshot' : 'Evidence from the static snapshot';

  return (
    <main className={experience ? 'skill-page skill-page--experience' : 'skill-page skill-page--professional'}>
      <header className="skill-header">
        <span className="skill-kicker"><Network size={17} /> Skills & evidence</span>
        <h1>{experience ? 'Neural Skill Network' : 'Technical Skills'}</h1>
        <p>Explore the skills behind the Project Vault, with links to the work that demonstrates them.</p>
      </header>
      <p className="skill-source" role="status">{snapshotError ? 'Evidence could not be loaded' : liveStatus || (snapshot ? 'Static evidence snapshot · checking Jac API' : 'Loading skill evidence…')}</p>
      {snapshotError && <button type="button" className="secondary-button" onClick={() => { setSnapshotError(false); setRetry(retry + 1); }}>Retry</button>}
      {graph && (
        <>
          <div className="skill-filters">
            <label><span>Search skills</span><span className="skill-search"><Search size={17} aria-hidden="true" /><input type="search" value={query} maxLength={80} placeholder={experience ? 'e.g. Docker, OCR, Verilog' : 'e.g. TypeScript, networking, Riven'} onChange={event => { setQuery(event.target.value); setSelection(null); }} /></span></label>
            <label><span>Category</span><select aria-label="Category" value={category} onChange={event => {
              const value = event.target.value;
              setCategory(value);
              setSelection(categories.find(node => node.id === value) ?? null);
            }}>
              <option value="">All categories</option>
              {categories.map(node => <option key={node.id} value={node.id}>{node.name}</option>)}
            </select></label>
            {experience && <div className="skill-focus-toggle" role="group" aria-label="Graph focus">
              <button type="button" aria-pressed={focusMode === 'skills'} onClick={() => { setFocusMode('skills'); reset(); }}>Skill focus</button>
              <button type="button" aria-pressed={focusMode === 'projects'} onClick={() => { setFocusMode('projects'); reset(); }}>Project focus</button>
            </div>}
          </div>
          {skills.length === 0 && <div className="skill-empty">
            <p role="status">No skills match your search and category.</p>
            <button type="button" onClick={reset}>Clear filters</button>
          </div>}
          <div ref={workspace} className={experience
            ? `skill-workspace skill-workspace--experience${inspectorOpen ? '' : ' skill-workspace--wide'}${expanded ? ' skill-workspace--expanded' : ''}`
            : 'skill-workspace--professional'}>
            {experience ? (
              <Suspense fallback={<p role="status">Loading graph view…</p>}>
                <SkillGraph overview={isOverview} groups={groups} hub={hub} neighbors={neighbors}
                  edges={isOverview ? [...overviewLinks.values()] : edges}
                  select={select} reset={reset} inspectorOpen={inspectorOpen} toggleInspector={() => setInspectorOpen(open => !open)}
                  expanded={fullscreen || expanded} toggleExpanded={toggleExpanded} />
              </Suspense>
            ) : (
              <div className="skill-groups">
                {categories.map(group => {
                  const entries = skills.filter(skill => categoryFor(skill.id)?.id === group.id);
                  if (!entries.length) return null;
                  return (
                    <section className="skill-group" key={group.id}>
                      <h2>{group.name}</h2>
                      <ul>
                        {entries.map(skill => {
                          const names = getProjects(skill.id).map(project => project.name);
                          return <li key={skill.id}>
                            <button type="button" className="skill-directory-card" aria-haspopup="dialog" aria-label={skill.name} aria-describedby={`skill-card-${skill.id}`}
                              onClick={event => { skillTrigger.current = event.currentTarget; select(skill); }}>
                              <TechnologyIcon skill={skill} category={group.id} />
                              <span className="skill-directory-copy">
                                <strong>{skill.name}</strong>
                                <span id={`skill-card-${skill.id}`}>{names.length ? names.join(' · ') : skill.classification}</span>
                              </span>
                              <ArrowRight size={15} aria-hidden="true" />
                            </button>
                          </li>;
                        })}
                      </ul>
                    </section>
                  );
                })}
              </div>
            )}
            {experience
              ? <ExperienceInspector node={hub} details={details} source={detailStatus} select={select} clear={() => { setSelection(null); setCategory(''); }} open={inspectorOpen} />
              : selected && <ProfessionalInspector node={selection} details={details} source={detailStatus} select={select}
                ownerProjects={ownerProjects} clear={() => {
                  setSelection(null);
                  skillTrigger.current?.focus({ preventScroll: true });
                }} />}
          </div>
        </>
      )}
    </main>
  );
}
