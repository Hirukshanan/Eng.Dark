import { closeDemoAuction, formatCents, initialAuction, placeDemoBid } from './bidnetAuction';

export const clients = ['Client A', 'Client B'];
export const initialBids = { 'Client A': '1000.00', 'Client B': '1049.99' };
export const initialSimulation = {
  auction: initialAuction,
  received: Object.fromEntries(clients.map(client => [client, initialAuction])),
  connection: 'Connected',
  stages: [],
  guided: [],
  paused: false,
  history: [],
  step: 0,
  status: 'Both simulated clients are connected and have joined demo.'
};

const demo = [
  { type: 'bid', client: 'Client A', amount: '1000.00' },
  { type: 'bid', client: 'Client B', amount: '1049.99' },
  { type: 'bid', client: 'Client B', amount: '1050.00' },
  { type: 'close' }
];

function packet(from, to, name, { protocol = 'TCP', tone, result, snapshot, status, connection } = {}) {
  return { from, to, name, protocol, tone, result, snapshot, status, connection, label: `${name} · ${from} → ${to}` };
}

const server = 'Server';
const lock = { lock: true, label: 'Auction lock held · validating and updating state' };
const release = { label: 'Auction lock released · preparing delivery' };

function stagesFor(auction, action) {
  if (action.type === 'discover') {
    return [
      packet('Client A', server, 'FIND', { protocol: 'UDP', result: 'Discovery request to port 5052 with a nonce', connection: 'Discovering' }),
      packet(server, 'Client A', 'SERVER', { protocol: 'UDP', result: 'Unicast reply echoes the nonce and advertises TCP port 5051' }),
      packet('Client A', server, 'Connect', { result: 'Open a persistent TCP connection on port 5051', connection: 'Connecting' }),
      packet('Client A', server, 'JOIN_AUCTION', { result: 'Join demo on the new connection' }),
      packet(server, 'Client A', 'AUCTION_STATE', { snapshot: auction, connection: 'Connected', status: 'Client A discovered the endpoint, connected over TCP, and joined demo.' })
    ];
  }
  if (action.type === 'close') {
    const snapshot = closeDemoAuction(auction);
    const winner = snapshot.leader ? `Winner: ${snapshot.leader} at ${formatCents(snapshot.price)}.` : 'Auction ended with no bids and no winner.';
    return [
      { ...lock, label: 'Auction lock held · closing at the server deadline', commit: snapshot },
      release,
      ...clients.map((client, index) => packet(server, client, 'AUCTION_ENDED', {
        snapshot, result: winner, status: index === 1 ? winner : undefined
      }))
    ];
  }

  const { client, amount } = action;
  const { auction: snapshot, reason } = placeDemoBid(auction, client, amount);
  const result = reason ? `${client}: bid rejected (${reason}).` : `${client}: bid accepted at ${formatCents(snapshot.price)}.`;
  return [
    {
      ...packet(client, server, 'PLACE_BID', { result: `${amount || 'Empty'} demo bid` }),
      label: `PLACE_BID · ${client} → Server${/^[0-9.]{1,12}$/.test(amount) ? ` · ${amount}` : ''}`
    },
    ...(reason === 'INVALID_AMOUNT' ? [{ label: 'Invalid amount format · rejected before acquiring the lock' }] : [{ ...lock, commit: snapshot }, release]),
    packet(server, client, 'BID_RESULT', {
      tone: reason ? 'rejected' : 'accepted', snapshot, result: reason ?? 'Accepted', status: result
    }),
    ...(reason ? [] : clients.map(to => packet(server, to, 'AUCTION_UPDATE', { snapshot })))
  ];
}

export function simulationReducer(state, action) {
  switch (action.type) {
    case 'reset':
      return { ...initialSimulation, step: state.step + 1 };
    case 'demo':
      return { ...initialSimulation, step: state.step + 1, stages: stagesFor(initialAuction, demo[0]), guided: demo.slice(1) };
    case 'pause':
      return state.stages.length ? { ...state, paused: !state.paused } : state;
    case 'start': {
      if (state.stages.length || (state.auction.closed && action.operation.type !== 'discover')) return state;
      return { ...state, step: state.step + 1, stages: stagesFor(state.auction, action.operation) };
    }
    case 'advance': {
      const [stage, ...remaining] = state.stages;
      if (stage !== action.stage || state.paused) return state;
      const auction = stage.commit ?? state.auction;
      const delivered = stage.snapshot && clients.includes(stage.to);
      const history = stage.protocol ? [...state.history.slice(-23), { ...stage, id: state.step }] : state.history;
      const [operation, ...nextGuided] = state.guided;
      const next = remaining.length === 0 && operation;
      return {
        auction,
        received: delivered ? { ...state.received, [stage.to]: stage.snapshot } : state.received,
        connection: stage.connection ?? state.connection,
        stages: next ? stagesFor(auction, operation) : remaining,
        guided: next ? nextGuided : state.guided,
        paused: false,
        history,
        step: state.step + 1,
        status: stage.status ?? state.status
      };
    }
    default:
      return state;
  }
}
