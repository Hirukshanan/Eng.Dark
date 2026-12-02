import { useLayoutEffect, useRef, useState } from 'react';
import { Box, CircleDot, Crosshair, Maximize2, Minimize2, PanelRightClose, PanelRightOpen, RotateCcw } from 'lucide-react';

const origin = { x: 0, y: 0, scale: 1 };
const slots = [[0, -1], [.72, -.88], [1, -.32], [1, .32], [.72, .88], [0, 1], [-.72, .88], [-1, .32], [-1, -.32], [-.72, -.88]];
const pageSize = slots.length;
const keyboardPan = { ArrowLeft: [-32, 0], ArrowRight: [32, 0], ArrowUp: [0, -32], ArrowDown: [0, 32] };

function orbit(nodes, x, y, rx, ry, insetLabels = false) {
  return nodes.map((node, index) => {
    const [dx, dy] = slots[Math.floor(index * slots.length / nodes.length)];
    return { ...node, x: x + dx * rx, y: y + dy * ry, labelSide: insetLabels && Math.abs(dx) === 1 ? -dx : 0, lower: dy > 0 };
  });
}

function placeNodes(width, height, overview, groups, hub, neighbors) {
  if (!overview) {
    const labelWidth = width < 450 ? 88 : 122;
    return {
      labelWidth,
      placed: [
        ...(hub ? [{ ...hub, x: width / 2, y: height / 2 - 9 }] : []),
        ...orbit(neighbors, width / 2, height / 2 - 9, Math.min(width / 2 - labelWidth / 2 - 10, 320), height / 2 - 61)
      ]
    };
  }

  const narrow = width < 400;
  const presentedGroups = narrow ? groups.slice(0, 1) : groups;
  const stacked = width < 620;
  const bandWidth = stacked ? width : width / 2;
  const bandHeight = stacked ? height / presentedGroups.length : height;
  const labelWidth = width < 400 ? 76 : Math.min(108, Math.floor(bandWidth * .26));
  return {
    labelWidth,
    placed: presentedGroups.flatMap(({ nodes }, index) => orbit(
      nodes,
      stacked ? width / 2 : bandWidth * (index + .5),
      stacked ? bandHeight * (index + .5) - 9 : height / 2 - 9,
      Math.min(bandWidth / 2 - labelWidth / 2 - 8, 210),
      Math.min(bandHeight / 2 - 48, 220),
      stacked && !narrow
    ))
  };
}

export default function SkillGraph({
  overview, groups, hub, neighbors, edges, select, reset, inspectorOpen, toggleInspector, expanded, toggleExpanded
}) {
  const viewport = useRef(null);
  const svg = useRef(null);
  const drag = useRef(null);
  const keyboardFocus = useRef(null);
  const [{ width, height }, setSize] = useState({ width: 600, height: 460 });
  const [view, setView] = useState(origin);
  const [page, setPage] = useState(0);
  const pages = overview ? 1 : Math.max(1, Math.ceil(neighbors.length / pageSize));
  const pageIndex = Math.min(page, pages - 1);

  useLayoutEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width && height) {
        setSize({ width, height });
        setView(origin);
      }
    });
    observer.observe(viewport.current);
    return () => observer.disconnect();
  }, []);

  useLayoutEffect(() => {
    if (hub?.id === keyboardFocus.current && keyboardFocus.current) {
      svg.current.querySelector(`[data-node-id="${hub.id}"]`)?.focus({ preventScroll: true });
      keyboardFocus.current = null;
    }
  }, [hub?.id]);

  const { labelWidth, placed } = placeNodes(width, height, overview, groups, hub, neighbors.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize));
  const coordinates = new Map(placed.map(node => [node.id, node]));
  const visible = edges.filter(edge => coordinates.has(edge.from) && coordinates.has(edge.to));

  function activate(node, keyboard = false) {
    if (keyboard && node.id !== hub?.id) keyboardFocus.current = node.id;
    setView(origin);
    setPage(0);
    select(node);
  }

  function zoom(change) {
    setView(current => {
      const scale = Math.min(2.1, Math.max(.75, current.scale + change));
      const factor = scale / current.scale;
      return { scale, x: width / 2 * (1 - factor) + current.x * factor, y: height / 2 * (1 - factor) + current.y * factor };
    });
  }

  function pan(x, y) {
    setView(current => ({ ...current, x: current.x + x, y: current.y + y }));
  }

  return (
    <div className={`skill-graph${overview ? ' skill-graph--overview' : ''}`}>
      <div className="skill-graph-toolbar">
        <ul className="skill-legend" aria-label="Graph legend"><li>Category</li><li>Skill</li><li>Project</li></ul>
        <div className="skill-view-tools" role="group" aria-label="Graph view controls">
          <button type="button" onClick={() => zoom(-.2)} aria-label="Zoom out">−</button>
          <button type="button" onClick={() => zoom(.2)} aria-label="Zoom in">+</button>
          <button type="button" onClick={() => setView(origin)}><Crosshair size={15} aria-hidden="true" /> Fit view</button>
          <button type="button" onClick={() => { setView(origin); setPage(0); reset(); }}><RotateCcw size={15} aria-hidden="true" /> Reset</button>
          <button type="button" aria-expanded={inspectorOpen} aria-controls="skill-experience-evidence" onClick={toggleInspector}>
            {inspectorOpen ? <PanelRightClose size={15} aria-hidden="true" /> : <PanelRightOpen size={15} aria-hidden="true" />}
            {inspectorOpen ? 'Hide evidence' : 'Show evidence'}
          </button>
          <button type="button" aria-pressed={expanded} onClick={toggleExpanded}>
            {expanded ? <Minimize2 size={15} aria-hidden="true" /> : <Maximize2 size={15} aria-hidden="true" />}
            {expanded ? 'Exit expanded view' : 'Expand workspace'}
          </button>
        </div>
      </div>
      <div ref={viewport} className="skill-graph-viewport">
        <svg ref={svg} width="100%" height="100%" viewBox={`0 0 ${width} ${height}`}
          role="group" aria-label="Interactive skill and project network" aria-describedby="skill-pan-help" tabIndex={0}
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
            if (event.target !== event.currentTarget || !keyboardPan[event.key]) return;
            event.preventDefault();
            pan(...keyboardPan[event.key]);
          }}>
          <g className="skill-graph-content" transform={`translate(${view.x} ${view.y}) scale(${view.scale})`}>
            {visible.map(({ from, to, kind }) => {
              const first = coordinates.get(from);
              const second = coordinates.get(to);
              const highlighted = from === hub?.id || to === hub?.id;
              return <line key={`${from}-${to}-${kind}`} aria-hidden="true"
                className={`skill-graph-edge${highlighted ? ' is-connected' : ''}`}
                x1={first.x} y1={first.y} x2={second.x} y2={second.y} />;
            })}
            {placed.map(node => {
              const active = hub?.id === node.id;
              const radius = active ? 25 : node.kind === 'skill' ? 14 : 19;
              const labelX = node.labelSide < 0 ? -labelWidth - radius - 5 : node.labelSide > 0 ? radius + 5 : -labelWidth / 2;
              const labelY = node.labelSide ? (node.lower ? -14 : 9) : radius + 5;
              const Icon = node.kind === 'category' ? CircleDot : Box;
              return (
                <g key={node.id} style={{ transform: `translate(${node.x}px, ${node.y}px)` }} role="button" tabIndex={0}
                  data-node-id={node.id} aria-label={node.name} aria-pressed={active}
                  className={`skill-node skill-node--${node.kind}${active ? ' is-selected' : ''}`}
                  onClick={() => activate(node)}
                  onKeyDown={event => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      activate(node, true);
                    }
                  }}>
                  <rect x={-labelWidth / 2} y={-radius - 5} width={labelWidth} height={radius * 2 + 46} fill="transparent" />
                  <circle className="skill-node-halo" r={radius + 5} aria-hidden="true" />
                  {node.kind === 'project'
                    ? <rect className="skill-node-shape" x={-radius * .77} y={-radius * .77} width={radius * 1.54} height={radius * 1.54} rx="6" transform="rotate(45)" />
                    : <circle className="skill-node-shape" r={radius} />}
                  {node.kind === 'skill'
                    ? <circle className="skill-node-core" r={active ? 5 : 3} aria-hidden="true" />
                    : <Icon x={-8} y={-8} width={16} height={16} aria-hidden="true" />}
                  <foreignObject x={labelX} y={labelY} width={labelWidth} height="46" aria-hidden="true">
                    <span>{node.name}</span>
                  </foreignObject>
                </g>
              );
            })}
          </g>
        </svg>
      </div>
      <div className="skill-graph-footer">
        <p id="skill-pan-help" className="skill-quiet">Drag the canvas or use the arrow keys to pan. {overview && width < 400 ? 'Switch focus to browse categories or projects.' : overview ? 'Connections show shared project evidence.' : 'Select a node to explore its connections.'}</p>
        {pages > 1 && <div className="skill-view-tools" aria-label="Graph results">
          <button type="button" disabled={pageIndex === 0} onClick={() => { setPage(pageIndex - 1); setView(origin); }}>Previous</button>
          <span>{pageIndex + 1} / {pages}</span>
          <button type="button" disabled={pageIndex >= pages - 1} onClick={() => { setPage(pageIndex + 1); setView(origin); }}>Next</button>
        </div>}
      </div>
    </div>
  );
}
