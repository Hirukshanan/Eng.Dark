import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Code2, Network, Search } from 'lucide-react';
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

function Inspector({ node, details, source, select, clear, focusOnSelection }) {
  const summary = useRef(null);
  useEffect(() => {
    if (node && focusOnSelection) summary.current?.focus();
  }, [node, focusOnSelection]);

  return (
    <aside className="skill-inspector" aria-label="Evidence inspector">
      <details open key={node?.id ?? 'overview'}>
        <summary ref={summary}>Evidence inspector</summary>
        {node ? (
          <div className="skill-inspector-body">
            <div className="skill-inspector-title">
              <h2>{node.name}</h2>
              <button type="button" onClick={clear}>Clear selection</button>
            </div>
            <p>{node.description}</p>
            {node.kind === 'project' && <div className="skill-inspector-project"><span>{node.status}</span><ProjectLink project={node} /></div>}
            {node.classification && <span className="skill-badge">{node.classification}</span>}
            {details && (
              <>
                <p className="skill-quiet" role="status">{source}</p>
                {!!details.projects?.length && <ul className="skill-linked-items" aria-label="Connected projects">
                  {details.projects.map(({ project, classification }) => (
                    <li key={project.id}><ProjectLink project={project} /><span className="skill-badge">{classification}</span></li>
                  ))}
                </ul>}
                {!!details.skills?.length && <ul className="skill-linked-items" aria-label="Applied skills">
                  {details.skills.map(({ skill, classification }) => (
                    <li key={skill.id}>
                      <button type="button" onClick={() => select(skill)}>{skill.name}</button>
                      <span className="skill-badge">{classification}</span>
                    </li>
                  ))}
                </ul>}
                {!!details.contributions.length && <div className="skill-evidence">
                  <h3>Contributions and evidence</h3>
                  {details.contributions.map(({ contribution, evidence }) => (
                    <article key={contribution.id}>
                      <h4>{contribution.name}</h4>
                      <span className="skill-badge">{contribution.classification}</span>
                      <p>{contribution.description}</p>
                      <ul>{evidence.map(item => <li key={item.id}><EvidenceLink node={item} /></li>)}</ul>
                    </article>
                  ))}
                </div>}
                {!!details.related?.length && <div className="skill-related">
                  <h3>Related skills through shared project work</h3>
                  {details.related.map(skill => <button type="button" key={skill.id} onClick={() => select(skill)}>{skill.name}</button>)}
                </div>}
                {!details.projects?.length && node.classification === 'Exploring' && <p>No project evidence is attached to this interest.</p>}
              </>
            )}
          </div>
        ) : <p>Select a skill or project to read its contribution evidence.</p>}
      </details>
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
  const term = query.trim().toLowerCase();
  const categoryFor = id => categories.find(node => edges.some(edge => edge.kind === 'belongs-to' && edge.from === id && edge.to === node.id));
  const skills = nodes.filter(node => {
    if (node.kind !== 'skill') return false;
    const group = categoryFor(node.id);
    return (!category || category === group?.id) && (!term || node.name.toLowerCase().includes(term) || group?.name.toLowerCase().includes(term));
  });
  const projectEdges = edges.filter(edge => edge.kind === 'applied-in');
  const visibleProjectIds = new Set(projectEdges.filter(edge => skills.some(skill => skill.id === edge.from)).map(edge => edge.to));
  const filteredProjects = category || term ? projects.filter(project => visibleProjectIds.has(project.id)) : projects;
  const getProjects = id => projects.filter(project => projectEdges.some(edge => edge.from === id && edge.to === project.id));
  const projectSelected = selection?.kind === 'project';
  const skillSelected = selection?.kind === 'skill';
  const secondaryColumn = { title: 'Projects', nodes: filteredProjects };
  let columns = [{ title: 'Categories', nodes: categories }, secondaryColumn];

  if (projectSelected) {
    columns = [
      { title: 'Projects', nodes: projects },
      { title: 'Applied skills', nodes: skills.filter(skill => projectEdges.some(edge => edge.from === skill.id && edge.to === selection.id)) }
    ];
  } else if (skillSelected) {
    columns = [
      { title: 'Skills', nodes: [selection, ...skills.filter(skill => skill.id !== selection.id && categoryFor(skill.id)?.id === categoryFor(selection.id)?.id)] },
      { title: 'Projects', nodes: getProjects(selection.id) }
    ];
  } else if (category || term) {
    const groups = category ? categories.filter(group => group.id === category) : [];
    columns = [...(groups.length ? [{ title: 'Category', nodes: groups }] : []), { title: 'Skills', nodes: skills }, secondaryColumn];
  } else if (focusMode === 'projects') {
    columns.reverse();
  }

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
    <main className="skill-page">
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
            <label><span>Search skills</span><span className="skill-search"><Search size={17} aria-hidden="true" /><input type="search" value={query} maxLength={80} placeholder="e.g. Docker, OCR, Verilog" onChange={event => { setQuery(event.target.value); setSelection(null); }} /></span></label>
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
          {skills.length === 0 && <p role="status">No matching skills. Try another term or category.</p>}
          <div className={experience ? 'skill-workspace' : 'skill-workspace skill-workspace--professional'}>
            {experience ? (
              <Suspense fallback={<p role="status">Loading graph view…</p>}>
                <SkillGraph columns={columns} edges={isOverview ? [...overviewLinks.values()] : edges} active={selection?.id} select={select} reset={reset} />
              </Suspense>
            ) : (
              <div className="skill-groups">
                {categories.map(group => {
                  const entries = skills.filter(skill => categoryFor(skill.id)?.id === group.id);
                  if (!entries.length) return null;
                  return (
                    <section className="skill-group" key={group.id}>
                      <h2><Code2 size={19} aria-hidden="true" /> {group.name}</h2>
                      <ul>
                        {entries.map(skill => (
                          <li key={skill.id}>
                            <button type="button" aria-pressed={selection?.id === skill.id} onClick={() => select(skill)}>{skill.name}</button>
                            <p>{skill.description}</p>
                            <div className="skill-inline-links">
                              {getProjects(skill.id).map(project => <ProjectLink project={project} key={project.id} />)}
                              {[...new Set(projectEdges.filter(edge => edge.from === skill.id).map(edge => edge.classification))].map(label => <span className="skill-badge" key={label}>{label}</span>)}
                              {skill.classification && <span className="skill-badge">{skill.classification}</span>}
                            </div>
                          </li>
                        ))}
                      </ul>
                    </section>
                  );
                })}
              </div>
            )}
            <Inspector node={selection} details={details} source={detailStatus} select={select} focusOnSelection={!experience} clear={() => setSelection(null)} />
          </div>
        </>
      )}
    </main>
  );
}
