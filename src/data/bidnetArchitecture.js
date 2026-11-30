const source = 'https://github.com/Hirukshanan/BidNet-RealTime-Auction/blob/84852462e82d1bd2f2aedf7a7f24dcd5fbf2434d';

export const protocolSource = `${source}/docs/protocol.md`;
export const engineSource = `${source}/docs/auction-engine.md`;
export const expirySource = `${source}/docs/auction-expiry.md`;

function node(id, title, x, y, description, contribution) {
  return { id, title, label: title, x, y, description, contribution };
}

function transport(from, to, description, path, kind) {
  return [from, to, description, path, false, kind];
}

export const bidnetNetwork = {
  title: 'TCP and UDP architecture',
  summary: 'A central Java server coordinates the auction. TCP carries the live session and UDP helps Swing clients find the server.',
  contributionLabel: 'My networking contribution',
  initialNode: 'listener',
  legend: [
    { label: 'TCP session', style: 'tcp' },
    { label: 'UDP discovery', style: 'udp' }
  ],
  groups: [],
  nodes: [
    node('swing', 'Swing clients', 150, 63, 'GuiClient connects through GuiConnection. A user can enter a host and TCP port manually or use Find servers.', 'I built the Swing client and discovery workflow.'),
    node('listener', 'TCP listener · 5051', 450, 63, 'BidNetServer.start accepts connections through one ServerSocket. 5051 is the default port.', 'I implemented the TCP session foundation.'),
    node('console', 'Console clients', 750, 63, 'ConsoleClient connects to the configured host and TCP port. It sends commands and receives live state over one persistent connection.'),
    node('search', 'GUI discovery socket', 150, 165, 'ServerDiscovery.find uses an ephemeral DatagramSocket to send FIND with a nonce, then listens briefly for matching replies.'),
    node('socket', 'Accepted TCP socket', 450, 165, 'The server has one accepted Socket per connected client, paired with that client’s Socket. The same connection carries commands, results and server-pushed updates.'),
    node('expiry', 'Expiry scheduler', 750, 165, 'The server-wide scheduler calls BidNetServer.expireAuction, which uses the engine’s authoritative deadline.'),
    node('udp', 'UDP responder · 5052', 150, 270, 'The responder reads FIND on the bound DatagramSocket and unicasts SERVER to the requester with the echoed nonce, its server identity and its configured TCP port.'),
    node('handler', 'Connection handler', 450, 270, 'BidNetServer.handleClient reads newline-delimited JSON. Commands use a connection-bound bidder identity and per-session subscriptions.', 'I integrated identity, subscriptions and bid routing.'),
    node('writer', 'Session writer', 750, 270, 'One writer per accepted connection sends complete UTF-8 JSON lines and flushes them to the TCP socket.'),
    node('queue', 'Outbound queue', 150, 408, 'Each session has a bounded 256-frame queue. Direct results go to the bidder. Auction updates and final events are enqueued for relevant subscribers.'),
    node('engine', 'Auction engine', 450, 408, 'AuctionEngine routes commands to the relevant Auction and returns immutable snapshots and results.'),
    node('state', 'In-memory state', 750, 408, 'Each Auction holds its price, leader, status, deadline and version in memory.')
  ],
  connections: [
    transport('swing', 'listener', 'Establishes the persistent TCP connection', 'M273 63 H327', 'tcp'),
    transport('console', 'listener', 'Establishes the persistent TCP connection', 'M627 63 H573', 'tcp'),
    ['swing', 'search', 'Starts optional endpoint discovery', 'M150 89 V139'],
    transport('search', 'udp', 'Sends FIND datagrams to discovery port 5052', 'M125 191 V244', 'udp'),
    transport('udp', 'search', 'Unicasts SERVER to the ephemeral reply port', 'M175 244 V191', 'udp'),
    transport('listener', 'socket', 'Accepts one server-side socket per client', 'M450 89 V139', 'tcp'),
    transport('socket', 'handler', 'Receives TCP command frames', 'M450 191 V244', 'tcp'),
    transport('writer', 'socket', 'Sends TCP responses and pushed snapshots', 'M627 270 H594 V165 H573', 'tcp'),
    ['handler', 'engine', 'Submits bids and requests snapshots', 'M450 296 V382'],
    ['handler', 'queue', 'Enqueues results and subscriber updates', 'M407 296 V350 H150 V382'],
    ['queue', 'writer', 'Hands off complete frames to the writer', 'M273 405 H325 V319 H750 V296'],
    ['expiry', 'engine', 'Closes the auction at its authoritative deadline', 'M795 191 V213 H895 V352 H510 V382'],
    ['engine', 'state', 'Validates and mutates auction state', 'M573 408 H627']
  ],
  note: 'TCP delivers ordered bytes per connection. UDP discovery advertises an endpoint. Bid and auction update messages travel over TCP.',
  source: protocolSource
};

export const bidnetThreads = {
  title: 'Thread architecture',
  summary: 'Two virtual threads handle each TCP connection. Blocking socket work stays off Swing’s Event Dispatch Thread.',
  contributionLabel: 'My session and Swing work',
  initialNode: 'handler',
  groups: [],
  nodes: [
    node('accept', 'TCP accept loop', 150, 63, 'BidNetServer.start blocks in ServerSocket.accept and starts one virtual handler for each accepted connection.'),
    node('handler', 'Virtual handler', 450, 63, 'Per connection, handleClient starts the writer, blocks in readLine(), and validates and dispatches commands. Socket reads never hold the auction lock.', 'I built the TCP session and routing layer.'),
    node('writer', 'Virtual writer', 750, 63, 'Per connection, Session.writeMessages takes complete frames from the bounded 256-frame queue and writes them to the socket. Only this thread writes to that server-side socket.'),
    node('udp', 'UDP responder', 150, 185, 'The normal server entry point starts one virtual discovery responder that waits on DatagramSocket.receive.'),
    node('state', 'Auction lock', 450, 185, 'Each Auction uses ReentrantLock for bid validation, mutation and closure. Concurrent collections hold auctions, sessions and subscriptions. Snapshots leave the lock before network I/O.'),
    node('clock', 'Expiry scheduler', 750, 185, 'A single server-wide scheduler uses one daemon platform worker to evaluate authoritative expiry.'),
    node('console', 'Console workers', 150, 335, 'ConsoleClient starts separate daemon platform threads for socket reading and keyboard commands. The calling thread waits for completion.'),
    node('io', 'Swing socket workers', 450, 335, 'GuiConnection connects and reads on a virtual thread and serializes writes on a separate virtual-thread executor.', 'I implemented Swing connection handling and EDT dispatch.'),
    node('edt', 'Swing EDT', 750, 335, 'GuiClient dispatches incoming state with SwingUtilities.invokeLater. Controls, rendering and the local countdown run on the EDT. Blocking I/O here would stall input and repainting.'),
    node('start', 'Server entry point', 150, 445, 'BidNetServer.main starts discovery and enters the TCP accept loop.')
  ],
  connections: [
    ['accept', 'handler', 'Starts the per-connection handler', 'M273 63 H327'],
    ['handler', 'writer', 'Starts the writer and enqueues frames', 'M573 63 H627'],
    ['handler', 'state', 'Validates and updates under the per-auction lock', 'M450 89 V159'],
    ['clock', 'state', 'Checks expiry and closes under the same lock', 'M627 185 H573'],
    ['start', 'udp', 'Starts the independent UDP responder', 'M90 419 V390 H20 V185 H27'],
    ['start', 'accept', 'Enters the TCP accept loop', 'M60 419 V405 H9 V63 H27'],
    ['handler', 'console', 'Reads commands sent by the console and queues replies', 'M400 89 V125 H300 V335 H273'],
    ['writer', 'io', 'Delivers server frames over TCP', 'M795 89 V128 H895 V260 H450 V309'],
    ['io', 'edt', 'Posts incoming state using invokeLater', 'M573 322 H627'],
    ['edt', 'io', 'Submits commands for serialized writes', 'M627 348 H573']
  ],
  note: 'A full outbound queue disconnects the slow client. EOF or I/O failure releases the socket and session; the handler interrupts its writer. Concurrent snapshots may enqueue out of order, so clients keep the newest version.',
  source: `${source}/src/main/java/com/bidnet/server/BidNetServer.java`
};
