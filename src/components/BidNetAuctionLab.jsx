import { useReducer, useState } from 'react';
import { ArrowDown, ArrowUp, LockKeyhole, Monitor, Server } from 'lucide-react';
import { formatCents } from '../lib/bidnetAuction';
import { clients, initialBids, initialSimulation, simultaneousAmount, simultaneousOpeningVersion, simulationReducer } from '../lib/bidnetSimulation';

const simultaneousBids = Object.fromEntries(clients.map(client => [client, simultaneousAmount]));

function NetworkLinks({ stage, paused, step, advance }) {
  const serverPoint = [300, 10];
  const clientPoints = { 'Client A': [150, 105], 'Client B': [450, 105] };
  const packets = stage?.packets ?? (stage?.protocol ? [stage] : []);

  return (
    <div className="bidnet-links" data-paused={paused}>
      <svg viewBox="0 0 600 115" preserveAspectRatio="none" aria-hidden="true">
        <path d="M150 105 L300 10 L450 105" className="bidnet-link-path" />
        {packets.map(item => {
          const inbound = item.to === 'Server';
          const point = clientPoints[inbound ? item.from : item.to];
          const [start, end] = inbound ? [point, serverPoint] : [serverPoint, point];
          return (
            <g key={`${step}-${item.from}-${item.to}`}>
              <path d={`M${start.join(' ')} L${end.join(' ')}`} className="bidnet-active-path" data-protocol={item.protocol} data-tone={item.tone} />
              <g transform={`translate(${start.join(' ')})`}>
                <circle r="5" className="bidnet-packet" data-protocol={item.protocol} data-tone={item.tone}
                  style={{ '--packet-x': `${end[0] - start[0]}px`, '--packet-y': `${end[1] - start[1]}px` }} />
              </g>
            </g>
          );
        })}
      </svg>
      <span className="bidnet-packet-label" data-protocol={stage?.protocol} data-tone={stage?.tone}>
        {packets.length > 0 && (packets[0].to === 'Server' ? <ArrowUp size={14} aria-hidden="true" /> : <ArrowDown size={14} aria-hidden="true" />)}
        {stage ? `${stage.protocol ? `${stage.protocol} · ` : ''}${stage.label}` : 'TCP links ready'}
      </span>
      {stage && <span key={step} className="bidnet-stage-clock" aria-hidden="true" onAnimationEnd={() => advance({ type: 'advance', stage })} />}
    </div>
  );
}

function HandlerThreads({ stage }) {
  return (
    <section className="bidnet-handlers" aria-label="Simulated connection handlers">
      <p className="bidnet-lock" data-held={Boolean(stage?.owner)}>
        <LockKeyhole size={13} aria-hidden="true" />
        ReentrantLock · {stage?.owner ? `Owned by ${stage.owner}` : stage?.contention ? 'Contended' : 'Free'}
      </p>
      <ul>
        {clients.map(client => {
          const ownsLock = stage?.owner === client;
          const waiting = stage?.waiting === client || stage?.contention;
          const threadStatus = ownsLock ? { accepted: 'Bid accepted', rejected: 'Bid rejected' }[stage.tone] ?? 'Validating'
            : waiting ? 'Waiting for lock' : stage?.requests ? 'Receiving request' : 'Idle';
          return (
            <li key={client} data-waiting={Boolean(waiting)} data-tone={ownsLock ? stage.tone : undefined}>
              <strong>{client} handler thread</strong>
              <span>{threadStatus}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function SimultaneousResult({ auction, history, received }) {
  const count = (name, tone) => history.filter(event => event.name === name && (!tone || event.tone === tone)).length;
  return (
    <section className="bidnet-inspector bidnet-experiment-result" aria-label="Simultaneous bid test results">
      <h3>Simultaneous bid test results</h3>
      <dl className="bidnet-event-detail">
        <div><dt>Requests submitted</dt><dd>{count('PLACE_BID')}</dd></div>
        <div><dt>Accepted bids</dt><dd data-tone="accepted">{count('BID_RESULT', 'accepted')}</dd></div>
        <div><dt>Rejected bids</dt><dd data-tone="rejected">{count('BID_RESULT', 'rejected')}</dd></div>
        <div><dt>Final auction price</dt><dd>{formatCents(auction.price)}</dd></div>
        <div><dt>Next minimum bid</dt><dd>{formatCents(auction.minimum)}</dd></div>
        <div><dt>Accepted-state version increment</dt><dd>+{auction.version - simultaneousOpeningVersion}</dd></div>
        <div><dt>Client synchronization</dt><dd>{clients.every(client => received[client].version === auction.version) ? 'Both clients synchronized' : 'Awaiting delivery'}</dd></div>
      </dl>
      <p>The ReentrantLock protects bid validation and auction state mutation as one critical section. The second handler validates against the updated state, preventing both equal-value bids from being accepted.</p>
    </section>
  );
}

function ProtocolInspector({ history }) {
  const [selectedId, setSelectedId] = useState(null);
  const selected = history.find(event => event.id === selectedId) ?? history.at(-1);
  return (
    <section className="bidnet-inspector" aria-label="Protocol inspector">
      <h3>Protocol inspector</h3>
      {selected ? (
        <>
          <div className="bidnet-event-list" role="group" aria-label="Recent protocol events">
            {[...history].reverse().map(event => (
              <button type="button" key={event.id} aria-pressed={event.id === selected.id} onClick={() => setSelectedId(event.id)}>
                <span>{event.from} → {event.to}</span>
                <span className="bidnet-event-name" data-protocol={event.protocol} data-tone={event.tone}>{event.protocol} <code>{event.name}</code></span>
              </button>
            ))}
          </div>
          <dl className="bidnet-event-detail">
            <div><dt>Selected message</dt><dd><code>{selected.name}</code></dd></div>
            <div><dt>Result</dt><dd data-tone={selected.tone}>{selected.result ?? 'Snapshot delivered'}</dd></div>
            <div><dt>Snapshot</dt><dd>{selected.snapshot ? `v${selected.snapshot.version}` : '—'}</dd></div>
          </dl>
        </>
      ) : <p className="case-caption">Send a bid or run discovery to inspect the protocol events.</p>}
    </section>
  );
}

export default function BidNetAuctionLab() {
  const [state, dispatch] = useReducer(simulationReducer, initialSimulation);
  const [bids, setBids] = useState(initialBids);
  const [mode, setMode] = useState('manual');
  const [schedule, setSchedule] = useState('automatic');
  const { auction, received, history, status, paused, step } = state;
  const stage = state.stages[0];
  const busy = Boolean(stage);
  const simultaneous = mode === 'simultaneous';
  const connection = stage?.name === 'FIND' ? 'Discovering' : state.connection;

  function chooseMode(nextMode) {
    setMode(nextMode);
    const isExperiment = nextMode === 'simultaneous';
    setBids(isExperiment ? simultaneousBids : initialBids);
    dispatch({ type: 'reset', simultaneous: isExperiment });
  }

  function startExperiment() {
    const first = schedule === 'automatic' ? clients[Math.floor(Math.random() * clients.length)] : schedule;
    dispatch({ type: 'simultaneous', first });
  }

  function submit(event, client) {
    event.preventDefault();
    if (mode === 'manual') dispatch({ type: 'start', operation: { type: 'bid', client, amount: bids[client] } });
  }

  return (
    <section className="detail-panel bidnet-lab" aria-labelledby="bidnet-lab-heading">
      <h2 id="bidnet-lab-heading">Interactive Auction Lab</h2>
      <p className="case-overview">Trace a bid from a desktop client through validation to the next auction snapshot.</p>
      <p className="case-caption">Illustrative JavaScript simulation. No Java execution, real TCP or UDP traffic, or actual multithreaded execution.</p>
      <div className="bidnet-toolbar">
        <div className="case-gallery-groups" role="group" aria-label="Simulation options">
          <button type="button" aria-pressed={mode === 'manual'} onClick={() => { if (mode !== 'manual') chooseMode('manual'); }}>Manual Mode</button>
          <button type="button" aria-pressed={mode === 'guided'} onClick={() => { if (mode !== 'guided') chooseMode('guided'); }}>Guided Demo</button>
          <button type="button" className="bidnet-experiment-option" aria-pressed={simultaneous} onClick={() => { if (!simultaneous) chooseMode('simultaneous'); }}>Simultaneous Bid Test</button>
        </div>
        <div className="case-gallery-navigation">
          {mode === 'guided' ? (
            <>
              <button type="button" onClick={() => dispatch({ type: 'demo' })}>{busy || history.length ? 'Replay demo' : 'Start demo'}</button>
              <button type="button" disabled={!busy} onClick={() => dispatch({ type: 'pause' })}>{paused ? 'Resume' : 'Pause'}</button>
            </>
          ) : simultaneous ? (
            <>
              <button type="button" disabled={busy} onClick={startExperiment}>{history.length ? 'Replay test' : 'Start simultaneous bid test'}</button>
              <button type="button" disabled={!busy} onClick={() => dispatch({ type: 'pause' })}>{paused ? 'Resume' : 'Pause'}</button>
            </>
          ) : (
            <>
              <button type="button" disabled={busy} onClick={() => dispatch({ type: 'start', operation: { type: 'discover' } })}>Show UDP discovery</button>
              <button type="button" disabled={busy || auction.closed} onClick={() => dispatch({ type: 'start', operation: { type: 'close' } })}>Close at deadline</button>
            </>
          )}
          <button type="button" onClick={() => chooseMode(mode)}>Reset lab</button>
        </div>
      </div>
      {simultaneous && (
        <div className="bidnet-experiment-settings">
          <div>
            <p>What happens when two clients submit the same bid at the same time?</p>
            <p className="case-caption">The browser models sequential lock acquisition. Automatic selection randomly chooses a simulated handler to go first.</p>
          </div>
          <label>
            Simulated scheduling
            <select value={schedule} disabled={busy} onChange={event => setSchedule(event.target.value)}>
              <option value="automatic">Automatic — either handler</option>
              <option value="Client A">Client A first</option>
              <option value="Client B">Client B first</option>
            </select>
          </label>
        </div>
      )}
      <div className="bidnet-topology">
        <div className="bidnet-lab-server" data-active={Boolean(stage?.lock || stage?.to === 'Server' || stage?.requests)} aria-label="Simulated auction server">
          <h3><Server size={18} aria-hidden="true" /> Auction server</h3>
          <div className="bidnet-port-label">TCP 5051 <span>UDP 5052</span></div>
          {simultaneous && <h4 className="bidnet-shared-state">Shared auction state</h4>}
          <dl className="bidnet-auction-data">
            <div><dt>Price</dt><dd>{formatCents(auction.price)}</dd></div>
            <div><dt>Leader</dt><dd>{auction.leader ?? 'No bids'}</dd></div>
            <div><dt>Minimum</dt><dd>{auction.closed ? 'Bidding closed' : formatCents(auction.minimum)}</dd></div>
            <div><dt>Version</dt><dd>{auction.version}</dd></div>
          </dl>
          {simultaneous ? <HandlerThreads stage={stage} /> : (
            <p className="bidnet-lock" data-held={Boolean(stage?.lock)}><LockKeyhole size={13} aria-hidden="true" /> {stage?.lock ? 'Auction lock held' : 'Auction lock free'}</p>
          )}
        </div>
        <NetworkLinks stage={stage} step={step} paused={paused} advance={dispatch} />
        <div className="bidnet-clients">
          {clients.map((client, index) => {
            const snapshot = received[client];
            const connected = index !== 0 || connection === 'Connected';
            const disabled = busy || auction.closed || mode !== 'manual';
            return (
              <form className="bidnet-lab-client" aria-labelledby={`bidnet-client-${index}`} key={client} onSubmit={event => submit(event, client)}>
                <h3 id={`bidnet-client-${index}`}><Monitor size={17} aria-hidden="true" /> {client}</h3>
                <p className="bidnet-connection" data-connected={connected}>{connected ? 'Connected' : `${connection} · TCP offline`}</p>
                <p className="bidnet-received">Received {formatCents(snapshot.price)} · v{snapshot.version} · {snapshot.leader === client ? 'You lead' : snapshot.leader ?? 'No bids'}{snapshot.closed ? ' · Closed' : ''}</p>
                <label htmlFor={`bidnet-bid-${index}`}>Bid amount</label>
                <input id={`bidnet-bid-${index}`} inputMode="decimal" maxLength={64} value={bids[client]} disabled={disabled}
                  onChange={event => setBids({ ...bids, [client]: event.target.value })} />
                <div className="case-gallery-navigation">
                  <button type="submit" disabled={disabled}>Place bid</button>
                  <button type="button" disabled={disabled} onClick={() => setBids({ ...bids, [client]: formatCents(snapshot.minimum) })}>Use current minimum</button>
                </div>
              </form>
            );
          })}
        </div>
      </div>
      <p className="bidnet-result" role="status">{status}</p>
      {simultaneous && !busy && history.length > 0 && <SimultaneousResult auction={auction} history={history} received={received} />}
      <ProtocolInspector key={history.length === 0 ? 'empty' : 'history'} history={history} />
      {simultaneous && (
        <>
          <p className="case-caption bidnet-delivery-note">This replay illustrates one delivery order. The Java implementation performs network I/O outside the lock, and clients ignore older snapshots by version.</p>
          <details className="bidnet-audit-reference">
            <summary>Original Java networking verification</summary>
            <p>Verified locally: Three simultaneous TCP sessions completed 20 rounds of competing equal bids. Each round accepted one bid, rejected two, and converged on the same state version.</p>
          </details>
        </>
      )}
    </section>
  );
}
