import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { engineSource, expirySource, protocolSource } from '../data/bidnetArchitecture';

const highlights = [
  'TCP & UDP Networking', 'Concurrent Bid Processing', 'Real-Time Auction Updates', 'Java Desktop Application'
];

export function BidNetOverview() {
  return (
    <div className="bidnet-overview">
      <p>I implemented the TCP session layer and auction networking integration, then developed the Swing client, UDP server discovery and runnable application packaging.</p>
      <ul className="bidnet-highlights" aria-label="Project highlights">
        {highlights.map(highlight => <li key={highlight}>{highlight}</li>)}
      </ul>
    </div>
  );
}

export function BidNetComparison({ images }) {
  return (
    <section className="detail-panel" aria-labelledby="bidnet-comparison-heading">
      <h2 id="bidnet-comparison-heading">One bid, two clients</h2>
      <p className="case-overview">Client A’s 1000.00 bid was accepted. Client B saw the same price and next minimum of 1050.00 without submitting a bid.</p>
      <div className="case-columns bidnet-comparison">
        {images.filter(item => item.comparison).map(({ image, comparison }) => (
          <figure className="case-screenshot" key={image.src}>
            <img {...image} loading="lazy" decoding="async" />
            <figcaption>
              <h3>{comparison}</h3>
              <a className="case-link" href={image.src} target="_blank" rel="noreferrer" aria-label={`Open full-size image: ${comparison}`}>
                Full-size image (new tab) <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

const lifecycle = [
  'Connect', 'Join by auction ID', 'Submit a bid', 'Validate under the auction lock',
  'Accept or reject', 'Push accepted state', 'Close at server deadline', 'Announce winner or no bids'
];
const frames = [
  ['JOIN_AUCTION', 'AUCTION_STATE', 'Join by ID. The reply includes the server-issued bidder ID and a snapshot.'],
  ['PLACE_BID', 'BID_RESULT', 'Send a decimal amount as a string. The bidder receives acceptance or a rejection reason and a snapshot.'],
  ['AUCTION_UPDATE', 'Subscribers', 'Push the accepted snapshot to all subscribers, including the bidder. A normal rejection does not broadcast a price update.'],
  ['AUCTION_ENDED', 'Subscribers', 'Push the final snapshot exactly once after the authoritative close, with the winner or no bidder.']
];

export function BidNetProtocol() {
  return (
    <>
      <p className="case-overview">The standard server starts one in-memory auction, <code>demo</code>, at 1000.00 with a ten-minute deadline. The engine supports multiple auctions. The shipped clients provide joining and bidding controls.</p>
      <ol className="case-flow bidnet-lifecycle" aria-label="Auction lifecycle">
        {lifecycle.map((step, index) => (
          <li key={step}>{step}{index < lifecycle.length - 1 && <ArrowRight size={15} aria-hidden="true" />}</li>
        ))}
      </ol>
      <dl className="bidnet-protocol-frames">
        {frames.map(([from, to, description]) => (
          <div className="architecture-details" key={from}>
            <dt><code>{from}</code> → <code>{to}</code></dt>
            <dd>{description}</dd>
          </div>
        ))}
      </dl>
      <ul className="case-list">
        <li>TCP messages are UTF-8 JSON lines with a <code>type</code> and object <code>payload</code>. A subscriber update can arrive before its join reply.</li>
        <li>The first bid must meet the starting price. Later bids require 5% above the current price, rounded up to cents. The server validates positive amounts and at most two decimal places.</li>
        <li>The Swing countdown estimates time remaining. The scheduler or the first late bid can trigger closure, with the lock guarding the one-time final transition.</li>
      </ul>
      <div className="database-sources">
        <a className="case-link" href={protocolSource}>TCP protocol <ArrowUpRight size={16} aria-hidden="true" /></a>
        <a className="case-link" href={engineSource}>Auction rules <ArrowUpRight size={16} aria-hidden="true" /></a>
        <a className="case-link" href={expirySource}>Authoritative expiry <ArrowUpRight size={16} aria-hidden="true" /></a>
      </div>
    </>
  );
}
