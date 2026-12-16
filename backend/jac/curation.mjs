// Each reference selects a published case-study contribution by its index.
// Team and applied context uses the same showcase's published repository/route.
export const categories = {
  languages: ['Programming languages', 'Languages used in projects or self-reported by the portfolio owner.'],
  frontend: ['Frontend development', 'Interfaces, application state and responsive layouts.'],
  backend: ['Backend & databases', 'APIs, data models and authorization boundaries.'],
  networking: ['Networking & concurrency', 'Transport, protocol and client/server behavior.'],
  mobile: ['Mobile development', 'Android workflows and on-device processing.'],
  devops: ['DevOps & verification', 'Repeatable builds, automation and tests.'],
  digital: ['Digital systems', 'Frame-gated RTL and simulation.'],
  games: ['Game development', 'Gameplay systems and engine development.'],
  graphs: ['Graph-based programming', 'Typed knowledge graphs and evidence traversal.'],
  interests: ['Engineering interests', 'Areas currently being explored.']
};

// Explicit status or negative capability assertions backed by each linked showcase.
export const projectEvidence = {
  riven: { teamSize: 4, development: 'ongoing' },
  'veil-of-veyra': { development: 'partial', gameEngine: 'Godot 4.7.2' },
  'taskflow-pro': { teamSize: 2, development: 'ongoing', deployment: 'unverified' },
  valluvam: { deployment: 'live' },
  bidnet: { teamSize: 3, deployment: 'unverified' },
  warrio: { collaborative: true, development: 'ongoing' },
  pricewise: {
    development: 'prototype', deployment: 'unverified',
    properties: {
      'retailer-prices': { conclusion: 'no', text: 'PriceWise simulates retailer offers using sample product prices from DummyJSON.' },
      'background-tracking': { conclusion: 'no', text: 'PriceWise checks price targets when the view loads. Background tracking and notification delivery are outside the implemented workflow.' }
    }
  },
  'fpga-pong': { teamSize: 4, development: 'ongoing', deployment: 'unverified' },
  'eng-dark': { languages: ['Jac', 'JavaScript'] }
};

export const skills = [
  ['typescript', 'TypeScript', 'languages', 'Typed product models and reactive interface logic.', 'pricewise', 0, 1],
  ['java', 'Java', 'languages', 'Socket services and a desktop auction client.', 'bidnet', 0, 1, 2],
  ['kotlin', 'Kotlin', 'languages', 'Android receipt input, recognition and product review.', 'warrio', 0, 1, 2],
  ['gdscript', 'GDScript', 'languages', 'Gameplay scripting for the Android RPG.', 'veil-of-veyra', 'applied'],
  ['cpp', 'C++', 'languages', 'Self-reported knowledge of C++.', { classification: 'Self-reported knowledge' }],
  ['csharp', 'C#', 'languages', 'Self-reported knowledge of C#.', { classification: 'Self-reported knowledge' }],
  ['react', 'React', 'frontend', 'Responsive bilingual public UI and administration surfaces.', 'valluvam', 0, 2],
  ['vue', 'Vue', 'frontend', 'Reusable product cards, catalog views and comparison UI.', 'pricewise', 0, 1, 2],
  ['reactivity', 'Reactive state', 'frontend', 'Shared browser state for navigation, favourites, history and targets.', 'pricewise', 1, 3],
  ['responsive', 'Responsive frontend', 'frontend', 'Layouts and navigation adapted for small screens.', 'pricewise', 2, 'valluvam', 0],
  ['external-api', 'External API integration', 'frontend', 'Fetched DummyJSON sample data into a searchable catalog.', 'pricewise', 0],
  ['browser-storage', 'Browser storage', 'frontend', 'Persisted favourites, history, preferences and price targets locally.', 'pricewise', 1, 3],
  ['tailwind', 'Tailwind CSS', 'frontend', 'Utility styling in the PriceWise frontend.', 'pricewise', 'applied'],
  ['rest', 'REST APIs', 'backend', 'Product, observation and scheduling endpoints plus public content APIs.', 'riven', 0, 1, 'valluvam', 1],
  ['auth', 'Authentication', 'backend', 'Session-based retailer authentication and JWT admin sign-in.', 'riven', 0, 2, 'valluvam', 3],
  ['isolation', 'Data isolation', 'backend', 'Workspace and retailer boundaries enforced in application queries.', 'riven', 0, 2, 'taskflow-pro', 2, 3],
  ['postgresql', 'PostgreSQL', 'backend', 'Schema migrations, ownership rules and composite foreign keys.', 'riven', 0, 1],
  ['mongodb', 'MongoDB', 'backend', 'Mongoose schemas supporting public content and administration.', 'valluvam', 1, 2],
  ['express', 'Node.js & Express', 'backend', 'Content and submission APIs for the nonprofit website.', 'valluvam', 1],
  ['full-stack', 'Full-stack development', 'backend', 'Built a bilingual nonprofit site and its publishing tools.', 'valluvam', 0, 1, 2, 3],
  ['workspaces', 'Workspace management', 'backend', 'Repository analysis, private workspaces and team membership.', 'taskflow-pro', 1, 2, 3],
  ['tcp', 'TCP sockets', 'networking', 'Connection identity, bid routing and live server updates.', 'bidnet', 0, 1],
  ['udp', 'UDP discovery', 'networking', 'Local auction-server discovery in the Java client.', 'bidnet', 2],
  ['protocol', 'Network protocols', 'networking', 'Integrated bid and subscription messages with the team auction engine.', 'bidnet', 1],
  ['swing', 'Java Swing', 'networking', 'Desktop auction client, GUI tests and runnable JAR.', 'bidnet', 2],
  ['virtual-threads', 'Java virtual threads', 'networking', 'Concurrency mechanism in the collaborative networking stack.', 'bidnet', 'team'],
  ['auction', 'Concurrent auction engine', 'networking', 'A BidNet teammate implemented the atomic auction engine and authoritative expiry.', 'bidnet', 'team:0'],
  ['android', 'Android development', 'mobile', 'Receipt workflows and retailer access in Warrio and landscape Android game work.', 'warrio', 0, 2, 4, 'veil-of-veyra', { description: 'Chapter I targets Android with a landscape gameplay and interface layout.' }],
  ['compose', 'Jetpack Compose', 'mobile', 'Receipt preview, editable OCR output and product review UI.', 'warrio', 0, 1, 2],
  ['ocr', 'ML Kit OCR', 'mobile', 'On-device recognition, image bounds and editable text output.', 'warrio', 1],
  ['parsing', 'Receipt parsing', 'mobile', 'Label-based suggestions with user review and ambiguity checks.', 'warrio', 2],
  ['docker', 'Docker & containerization', 'devops', 'Backend and frontend Dockerfiles, context exclusions and standalone output.', 'taskflow-pro', 0],
  ['terraform', 'Terraform', 'devops', 'Infrastructure as code for local Docker services and Azure resources.', 'taskflow-pro', 6],
  ['jenkins', 'Jenkins', 'devops', 'A teammate implemented the TaskFlow Pro pipeline.', 'taskflow-pro', 'team'],
  ['ci', 'CI & automated testing', 'devops', 'Android CI and Riven browser regression checks.', 'warrio', 3, 'riven', 2],
  ['vite', 'Vite', 'devops', 'Static build tooling for the Vue application.', 'pricewise', 'applied'],
  ['verilog', 'Verilog RTL', 'digital', 'Ball registers, synchronous reset and frame-gated movement.', 'fpga-pong', 0, 1, 2],
  ['digital-logic', 'Digital logic', 'digital', 'Clock gating of position updates, pause and collision behavior.', 'fpga-pong', 0, 1, 2],
  ['testbenches', 'RTL testbenches', 'digital', 'Self-checking collision cases in simulation.', 'fpga-pong', 2],
  ['godot', 'Godot', 'games', 'Godot engine and GL Compatibility for Chapter I.', 'veil-of-veyra', 'applied'],
  ['game-systems', 'Game systems', 'games', 'Combat, traversal and progression in the Chapter I RPG.', 'veil-of-veyra', 'applied'],
  ['jac', 'Jac', 'graphs', 'Typed nodes, relationships and walkers for portfolio evidence.', 'eng-dark', 0],
  ['cybersecurity', 'Cybersecurity', 'interests', 'An area of interest in the engineering profile.']
];
