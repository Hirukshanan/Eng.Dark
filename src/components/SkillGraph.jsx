import { useEffect, useLayoutEffect, useRef, useState } from 'react';

const origin = { x: 0, y: 0, scale: 1 };
const rowHeight = 48;
const maxScale = 1.8;

export default function SkillGraph({ columns, edges, active, select, reset }) {
  const viewport = useRef(null);
  const drag = useRef(null);
  const keyboardFocus = useRef(null);
  const [width, setWidth] = useState(600);
  const [view, setView] = useState(origin);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(220, entry.contentRect.width)));
    observer.observe(viewport.current);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    if (active && active === keyboardFocus.current) {
      viewport.current.querySelector(`[data-node-id="${active}"]`)?.focus();
      keyboardFocus.current = null;
    }
  }, [active]);

  const rows = Math.max(1, ...columns.map(column => column.nodes.length));
  const height = Math.max(220, 52 + rows * rowHeight);
  const step = (width - 18) / columns.length;
  const nodeWidth = Math.min(230, step - 16);
  const coords = new Map(columns.flatMap((column, index) => column.nodes.map((node, row) => [
    node.id, { x: 9 + index * step + step / 2, y: 62 + row * rowHeight }
  ])));
  const visible = edges.filter(edge => coords.has(edge.from) && coords.has(edge.to));
  const related = new Set(visible.filter(edge => edge.from === active || edge.to === active).flatMap(edge => [edge.from, edge.to]));
  const zoom = change => setView(current => {
    const scale = Math.min(maxScale, Math.max(0.75, current.scale + change));
    const factor = scale / current.scale;
    return { scale, x: width / 2 * (1 - factor) + current.x * factor, y: height / 2 * (1 - factor) + current.y * factor };
  });
  const pan = (x, y) => setView(current => ({ ...current, x: current.x + x, y: current.y + y }));

  return (
    <div className="skill-graph">
      <div className="skill-graph-toolbar">
        <ul className="skill-legend" aria-label="Graph legend">
          <li>Category</li><li>Skill</li><li>Project</li>
        </ul>
        <div className="skill-view-tools" role="group" aria-label="Graph view controls">
          <button type="button" onClick={() => zoom(-0.2)} aria-label="Zoom out">−</button>
          <button type="button" onClick={() => zoom(0.2)} aria-label="Zoom in">+</button>
          <button type="button" onClick={() => setView(origin)}>Fit view</button>
          <button type="button" onClick={() => { setView(origin); reset(); }}>Reset</button>
        </div>
      </div>
      <div ref={viewport} className="skill-graph-viewport">
        <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}
          role="group" aria-label="Interactive skill and project network"
          aria-describedby="skill-pan-help" tabIndex={0}
          onPointerDown={event => {
            if (event.button !== 0 || event.target.closest('[role="button"]')) return;
            drag.current = { x: event.clientX, y: event.clientY };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={event => {
            if (!drag.current) return;
            pan(event.clientX - drag.current.x, event.clientY - drag.current.y);
            drag.current = { x: event.clientX, y: event.clientY };
          }}
          onLostPointerCapture={() => { drag.current = null; }}
          onKeyDown={event => {
            if (event.target !== event.currentTarget) return;
            const offsets = { ArrowLeft: [-32, 0], ArrowRight: [32, 0], ArrowUp: [0, -32], ArrowDown: [0, 32] };
            if (offsets[event.key]) {
              event.preventDefault();
              pan(...offsets[event.key]);
            }
          }}>
          <g className="skill-graph-content" transform={`translate(${view.x} ${view.y}) scale(${view.scale})`}>
            {visible.map(({ from, to, kind }) => {
              const first = coords.get(from);
              const second = coords.get(to);
              const left = first.x < second.x ? first : second;
              const right = left === first ? second : first;
              const start = left.x + nodeWidth / 2;
              const end = right.x - nodeWidth / 2;
              const middle = (start + end) / 2;
              const highlighted = from === active || to === active;
              return <path key={`${from}-${to}-${kind}`} aria-hidden="true"
                className={`skill-graph-edge ${highlighted ? 'is-connected' : ''}`}
                d={`M${start} ${left.y} C${middle} ${left.y}, ${middle} ${right.y}, ${end} ${right.y}`} />;
            })}
            {columns.map(({ title, nodes }, index) => (
              <g key={title}>
                <text aria-hidden="true" className="skill-graph-column-label" x={9 + index * step + step / 2} y="26" textAnchor="middle">{title}</text>
                {nodes.map(node => {
                  const { x, y } = coords.get(node.id);
                  const selected = active === node.id;
                  const dim = active && !selected && !related.has(node.id);
                  return (
                    <g key={node.id} transform={`translate(${x} ${y})`} role="button" tabIndex={0}
                      data-node-id={node.id} aria-label={node.name} aria-pressed={selected}
                      className={`skill-node skill-node--${node.kind}${selected ? ' is-selected' : ''}${dim ? ' is-dim' : ''}`}
                      onClick={() => { setView(origin); select(node); }}
                      onKeyDown={event => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault();
                          keyboardFocus.current = selected ? null : node.id;
                          setView(origin);
                          select(node);
                        }
                      }}>
                      <rect x={-nodeWidth / 2} y="-19" width={nodeWidth} height="38" rx="8" />
                      <foreignObject x={-nodeWidth / 2} y="-19" width={nodeWidth} height="38" aria-hidden="true">
                        <span>{node.name}</span>
                      </foreignObject>
                    </g>
                  );
                })}
              </g>
            ))}
          </g>
        </svg>
      </div>
      <p id="skill-pan-help" className="skill-quiet">Drag the canvas or focus it and use the arrow keys to pan. Use the buttons to zoom.</p>
    </div>
  );
}
