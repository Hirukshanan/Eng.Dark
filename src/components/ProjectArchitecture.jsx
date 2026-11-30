import { useId, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';

const diagramWidth = 900;
const diagramHeight = 500;

export default function ProjectArchitecture({ architecture }) {
  const id = useId();
  const [selectedId, setSelectedId] = useState(architecture.initialNode);
  const { groups, nodes, connections, summary, note, source, title = 'System architecture', contributionLabel = 'My backend contribution area', showPlan, legend } = architecture;
  const nodesById = Object.fromEntries(nodes.map(node => [node.id, node]));
  const selected = nodesById[selectedId];
  const isRelated = ([from, to]) => from === selectedId || to === selectedId;

  return (
    <section className="detail-panel project-architecture" aria-labelledby={`${id}-heading`}>
      <h2 id={`${id}-heading`}>{title}</h2>
      <p className="architecture-summary">{summary}</p>
      <div className="architecture-legend">
        <span>Select a component to see its responsibilities and connections.</span>
        {legend?.map(({ label, style }) => (
          <span key={style}><i className={`architecture-legend-line architecture-legend-line--${style}`} aria-hidden="true" /> {label}</span>
        ))}
        {showPlan ? (
          <span className="architecture-plan-key">Solid node: implemented RTL · dashed nodes and paths: planned integration</span>
        ) : (
          <span><i className="architecture-contribution-dot" aria-hidden="true" /> {contributionLabel}</span>
        )}
      </div>

      <div className="architecture-layout">
        <div className="architecture-diagram" role="group" aria-label="Architecture components">
          {groups.map(({ label, left, top, width, height }) => (
            <div
              key={label}
              className="architecture-group"
              aria-hidden="true"
              style={{ left: `${left}%`, top: `${top}%`, width: `${width}%`, height: `${height}%` }}
            >
              {label}
            </div>
          ))}
          <svg
            className="architecture-edges"
            viewBox={`0 0 ${diagramWidth} ${diagramHeight}`}
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              {['normal', 'related'].map(kind => (
                <marker
                  key={kind}
                  id={`${id}-arrow-${kind}`}
                  viewBox="0 0 8 8"
                  refX="7"
                  refY="4"
                  markerWidth="8"
                  markerHeight="8"
                  markerUnits="userSpaceOnUse"
                  orient="auto"
                >
                  <path className={`architecture-arrow architecture-arrow--${kind}`} d="M0 0 L8 4 L0 8 Z" />
                </marker>
              ))}
            </defs>
            {connections.map(edge => {
              const [from, to, , path, planned, style] = edge;
              const kind = isRelated(edge) ? 'related' : 'normal';

              return (
                <path
                  key={`${from}-${to}`}
                  d={path}
                  className={`architecture-edge architecture-edge--${kind}${planned ? ' architecture-edge--planned' : ''}${style ? ` architecture-edge--${style}` : ''}`}
                  markerEnd={`url(#${id}-arrow-${kind})`}
                  vectorEffect="non-scaling-stroke"
                />
              );
            })}
          </svg>
          {nodes.map(node => (
            <button
              key={node.id}
              type="button"
              className={node.planned ? 'architecture-node architecture-node--planned' : 'architecture-node'}
              aria-label={node.contribution ? `${node.title}, ${contributionLabel.toLowerCase()}` : node.title}
              aria-pressed={node.id === selectedId}
              aria-controls={`${id}-details`}
              style={{
                left: `${node.x / diagramWidth * 100}%`,
                top: `${node.y / diagramHeight * 100}%`
              }}
              onClick={() => setSelectedId(node.id)}
            >
              {node.contribution && <i className="architecture-contribution-dot" aria-hidden="true" />}
              {node.label}
            </button>
          ))}
        </div>

        <div id={`${id}-details`} className="architecture-details" role="region" aria-label="Selected component">
          <div aria-live="polite" aria-atomic="true">
            <h3>{selected.title}</h3>
            <p>{selected.description}</p>
            {selected.contribution && (
              <p className="architecture-ownership">
                <strong>My contribution</strong>
                {selected.contribution}
              </p>
            )}
          </div>
          <h4>Connections</h4>
          <ul>
            {connections.filter(isRelated).map(([from, to, action]) => (
              <li key={`${from}-${to}`}>
                <span>{nodesById[from].title} → {nodesById[to].title}</span>
                {action}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <footer className="architecture-footer">
        <p>{note}</p>
        <a className="case-link" href={source}>
          Architecture reference <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </footer>
    </section>
  );
}
