import BidNetAuctionLab from '../components/BidNetAuctionLab';
import { BidNetOverview, BidNetComparison, BidNetProtocol } from '../components/BidNetSections';
import { bidnetNetwork, bidnetThreads } from './bidnetArchitecture';

export const bidnetRepository = 'https://github.com/Hirukshanan/BidNet-RealTime-Auction';
export const bidnetRevision = '84852462e82d1bd2f2aedf7a7f24dcd5fbf2434d';
const assetBase = `${import.meta.env.BASE_URL}projects/bidnet/`;

function screenshot(group, file, title, description, comparison) {
  return {
    group, title, description, comparison,
    image: { src: `${assetBase}${file}.webp`, alt: `BidNet Swing client. ${description}`, width: 1186, height: 845 }
  };
}

const connection = 'Connection and auction interface';
const bidding = 'Live bidding and validation';
const result = 'Auction result and disconnection';
const gallery = [
  screenshot(connection, '02-auction-interface', 'Auction interface', 'The joined demo auction shows the 1000.00 starting minimum and enabled bid controls.'),
  screenshot(connection, '01-client-connected', 'Client connected', 'A loopback TCP connection is open and the client is ready to join demo.'),
  screenshot(bidding, '03-first-bid-accepted-client-a', 'First bid accepted', 'Client A receives acceptance at 1000.00 and sees a 1050.00 next minimum.', 'Client A receives the bid result'),
  screenshot(bidding, '04-live-update-client-b', 'Live update on Client B', 'Client B receives the same version and 1050.00 minimum without placing a bid.', 'Client B receives the live update'),
  screenshot(bidding, '05-low-bid-rejected-client-b', 'Low bid rejected', 'Client B sees BID_TOO_LOW after submitting 1049.99.'),
  screenshot(bidding, '06-competing-bid-client-b', 'Competing bid accepted', 'Client B takes the lead at 1050.00, with a 1102.50 next minimum.'),
  screenshot(result, '08-final-winner-client-b', 'Winner notification', 'Client B is named the winner at 1050.00 and bidding is disabled.'),
  screenshot(result, '07-final-result-observer-client-a', 'Final result on Client A', 'The observing client sees the closed state and the 1050.00 final price.'),
  screenshot(result, '09-disconnected-client-a', 'Client disconnected', 'Client A returns to offline while the other client remains connected.')
];

export const bidnetCover = gallery.find(item => item.title === 'Competing bid accepted').image;

function contribution(title, description, evidence) {
  return { title, description, links: evidence.map(([path, label]) => ({ label, url: `${bidnetRepository}/${path}` })) };
}

export default {
  OverviewExtra: BidNetOverview,
  GalleryExtra: BidNetComparison,
  ProtocolDetails: BidNetProtocol,
  architecture: bidnetNetwork,
  threadArchitecture: bidnetThreads,
  InteractiveDemo: BidNetAuctionLab,
  demoBeforeStack: true,
  collapseEvidence: true,
  gallery,
  screenshotCaption: 'Genuine local Swing application captures with synthetic auction participants.',
  contributionTitle: 'My engineering contributions',
  contributions: [
    contribution('TCP foundation', 'Implemented the initial TCP server and console connection foundation, with communication tests.', [
      ['commit/82d01ab', 'TCP foundation commit'], ['pull/3', 'PR #3']
    ]),
    contribution('Auction networking', 'Integrated the team’s auction engine with connection identities, subscriptions, bid routing and live TCP updates.', [
      ['commit/e5eeaf0', 'Auction networking commit'], ['pull/11', 'PR #11']
    ]),
    contribution('Swing client and discovery', 'Built the desktop client and GUI tests, added UDP discovery and onboarding guidance, and packaged a runnable JAR.', [
      ['commit/c066791', 'Swing client and packaging'], ['commit/d3b6743', 'UDP discovery'], ['pull/15', 'PR #15']
    ])
  ],
  teamContributions: [
    {
      ...contribution('Ilmam', 'Atomic auction engine and authoritative expiry.', [['pull/10', 'Engine PR #10'], ['pull/13', 'Expiry PR #13']]),
      workTitle: 'Concurrent auction engine'
    },
    contribution('Risapan', 'Later live console client, LAN verification work, discovery deduplication and startup-error improvements.', [
      ['pull/12', 'Console PR #12'], ['pull/14', 'LAN verification PR #14'], ['pull/16', 'Discovery fixes PR #16']
    ])
  ],
  stack: {
    'Application': ['Java 21', 'Java Swing'],
    'Networking and concurrency': ['TCP sockets', 'UDP sockets', 'Java virtual threads', 'Jackson'],
    'Build and verification': ['Maven', 'JUnit 5', 'GitHub Actions']
  },
  verification: {
    title: 'Testing & Validation',
    summary: 'Offline Maven verify passed 53 tests with zero failures, errors or skips and built a runnable JAR. Shading emitted duplicate metadata warnings.',
    checks: [
      'TCP 5051 and UDP discovery 5052 responded on loopback.',
      'Three simultaneous TCP sessions passed 20 rounds of competing equal bids. Each round accepted one, rejected two and converged on the same version.',
      'The two remaining sessions continued receiving updates after the third disconnected.',
      'Two Swing clients showed live updates, low-bid rejection, competing accepted bids and the winner notification. The committed demo launcher used a 38-second deadline for the capture.',
      'GitHub Actions is configured for Windows and macOS. This local verification ran on Windows.'
    ],
    links: [
      { label: 'Networking tests', url: `${bidnetRepository}/blob/${bidnetRevision}/src/test/java/com/bidnet/AuctionNetworkingTest.java` },
      { label: 'Committed demo launcher', url: `${bidnetRepository}/blob/${bidnetRevision}/docs/verification/DemoLauncher.java` },
      { label: 'Three-computer verification runbook', url: `${bidnetRepository}/blob/${bidnetRevision}/docs/verification/three-computer-demo.md` }
    ]
  },
  limitations: [
    'Three-computer LAN verification remains pending. No production deployment has been verified.',
    'Auction state lives in memory and resets on restart. The clients have no auction creation interface or item catalog.',
    'TCP traffic is plaintext. There are no authenticated accounts. Bidder identities are connection-bound, and reconnecting requires joining again.',
    'The protocol has no application-level heartbeat. A silently lost network path depends on OS detection and subsequent socket activity.'
  ]
};
