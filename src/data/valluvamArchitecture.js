const nodes = [
  ['public', 'Public website', 150, 65, 'Visitors browse organization information and published content, or submit volunteer applications and contact enquiries.'],
  ['client', 'React and Vite', 450, 65, 'One React application uses React Router for public routes and the protected administration layout.'],
  ['admin', 'Admin interface', 750, 65, 'Staff sign in and manage events, albums, team profiles, support options, settings and submissions.'],
  ['hosting', 'Netlify static hosting', 150, 168, 'Netlify serves the built Vite assets and returns the SPA entry page for client-side routes.'],
  ['functions', 'Netlify Functions', 450, 168, 'Netlify rewrites /api/* to a function. The serverless-http adapter wraps the same Express application used locally.'],
  ['express', 'Express REST API', 750, 168, 'A single modular API handles health, authentication, content, forms, uploads and administration.'],
  ['turnstile', 'Cloudflare Turnstile', 150, 280, 'The form controllers verify a submitted challenge token with Cloudflare before accepting a contact or volunteer submission.'],
  ['routes', 'Routes and controllers', 450, 280, 'Controllers query published content, process forms and apply authorized content changes. JWT middleware protects private routes.'],
  ['auth', 'JWT and admin checks', 750, 280, 'Login verifies the bcrypt hash and signs a JWT. Protected requests verify the Bearer token, load the user and check the admin role where required.'],
  ['cloudinary', 'Cloudinary', 150, 416, 'Authorized event, gallery and team media handlers use Cloudinary for image storage. Documents store media URLs and public IDs.'],
  ['models', 'Mongoose models', 450, 416, 'Eight schemas define documents, validation, embedded photos and the optional album-to-event reference.'],
  ['mongo', 'MongoDB', 750, 416, 'One document database stores content, administrator identities and submissions.']
].map(([id, title, x, y, description]) => ({ id, title, label: title, x, y, description }));

export default {
  title: 'System architecture',
  summary: 'A MERN full-stack application with one modular REST backend.',
  contributionLabel: 'Solo full-stack development',
  initialNode: 'functions',
  groups: [],
  nodes: nodes.map(node => node.id === 'express' ? {
    ...node,
    contribution: 'I implemented the shared Express API and its Netlify Functions adapter.'
  } : node),
  connections: [
    ['public', 'client', 'Renders public routes', 'M272 65 H327'],
    ['admin', 'client', 'Renders protected routes', 'M628 65 H573'],
    ['hosting', 'client', 'Serves the SPA and static assets', 'M150 142 V112 H400 V92'],
    ['client', 'functions', 'Sends REST requests through the /api rewrite', 'M450 92 V141'],
    ['functions', 'express', 'Wraps the existing Express app', 'M572 168 H627'],
    ['express', 'routes', 'Dispatches public and authorized requests', 'M700 194 V220 H500 V253'],
    ['express', 'auth', 'Applies middleware on protected routes', 'M750 194 V253'],
    ['auth', 'routes', 'Allows authorized requests to reach handlers', 'M628 280 H573'],
    ['routes', 'turnstile', 'Verifies public form challenges server-side', 'M328 280 H273'],
    ['routes', 'cloudinary', 'Uploads and manages images', 'M400 306 V355 H150 V389'],
    ['routes', 'models', 'Reads and writes application documents', 'M450 306 V389'],
    ['models', 'mongo', 'Queries and persists documents', 'M572 416 H627']
  ],
  note: 'The arrows summarize request and data paths. The same Express app powers local development and the deployed function.',
  source: 'https://github.com/Hirukshanan/Valluvam/blob/5ba4d5cb5c7804a9dd509249cbd27c59ed772e8b/netlify.toml'
};
