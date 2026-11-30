import valluvamArchitecture from './valluvamArchitecture';
import valluvamRecognition from './valluvamRecognition';
import { ValluvamOverview, ValluvamDatabase, ValluvamPublication } from '../components/ValluvamSections';

export const valluvamRepository = 'https://github.com/Hirukshanan/Valluvam';
export const valluvamRevision = '5ba4d5cb5c7804a9dd509249cbd27c59ed772e8b';
export const valluvamWebsite = 'https://valluvam.netlify.app/';
const auditedSource = `${valluvamRepository}/blob/${valluvamRevision}`;
const assetBase = `${import.meta.env.BASE_URL}projects/valluvam/`;
const localDemo = 'Local demo with synthetic data.';

function screenshot(group, file, title, alt, description, width = 1440, height = 900) {
  return { group, title, description, image: { src: `${assetBase}${file}.webp`, alt, width, height } };
}

const publicSite = 'Public Website';
const admin = 'Administration & Content Management';
const mobile = 'Mobile Experience';
const gallery = [
  screenshot(publicSite, '01-home-desktop', 'Homepage', 'Valluvam homepage with its nonprofit mission, hero photograph and navigation.', localDemo),
  screenshot(publicSite, '02-about-desktop', 'About Valluvam', 'The About page describes the organization, its aims and its community work.', localDemo),
  screenshot(publicSite, '04-events-desktop', 'Public events', 'Valluvam events page listing published demonstration activities.', localDemo),
  screenshot(publicSite, '05-gallery-desktop', 'Photo albums', 'Valluvam gallery with a synthetic workshop album using the site logo.', localDemo),
  screenshot(publicSite, '03-our-work-desktop', 'Our Work', 'Overview of Valluvam’s educational and community work.', 'Local capture of the public programme overview.'),
  screenshot(publicSite, '08-contact-desktop', 'Contact', 'Contact enquiry form alongside synthetic organization contact details.', localDemo),
  screenshot(publicSite, '06-volunteer-desktop', 'Volunteer', 'Public volunteer page with information about applying to help.', 'Local capture of the volunteer application page.'),
  screenshot(publicSite, '07-support-desktop', 'Support', 'Support page with a demonstration option for contributing learning materials.', localDemo),
  screenshot(admin, '10-admin-dashboard-desktop', 'Admin dashboard', 'Valluvam dashboard with synthetic event totals, submissions and recent activity.', localDemo),
  screenshot(admin, '12-admin-event-editor-desktop', 'Event editor', 'Administration form for creating an event with a date, location, status and optional image.', 'Local admin demo. The editor is empty.'),
  screenshot(admin, '11-admin-events-desktop', 'Event management', 'Administrator event list showing synthetic drafts and published events.', localDemo),
  screenshot(admin, '09-admin-login-desktop', 'Admin sign-in', 'Valluvam admin sign-in screen with empty email and password fields.', 'Local capture. The sign-in fields are empty.'),
  screenshot(mobile, '13-home-mobile', 'Mobile homepage', 'The Valluvam homepage hero and nonprofit mission on a narrow mobile screen.', localDemo, 390, 844)
];

export const valluvamCover = gallery[0].image;

function contribution(title, description, commits) {
  return { title, description, links: commits.map(([sha, label]) => ({ label, url: `${valluvamRepository}/commit/${sha}` })) };
}

export default {
  OverviewExtra: ValluvamOverview,
  DataModel: ValluvamDatabase,
  InteractiveDemo: ValluvamPublication,
  recognition: valluvamRecognition,
  collapseEvidence: true,
  gallery,
  galleryWebsite: valluvamWebsite,
  screenshotCaption: 'Authentic local Playwright captures. Demo records and counts are synthetic.',
  features: [
    { title: 'Public website', description: 'Home, About and Our Work introduce the nonprofit. Visitors can browse events and albums, volunteer, explore support options or send an enquiry. The responsive interface supports English and Tamil, and staff-authored content stays in its original language.' },
    { title: 'Administration and publishing', description: 'The protected dashboard shows counts and recent activity. Staff manage event drafts and publication, album covers and photos, team profiles, support options and settings. Applications and messages have dedicated review screens.' }
  ],
  securityNotes: [
    'The API verifies bcrypt hashes and issues JWTs. The browser stores the JWT in local storage and sends it as a Bearer token. Server middleware verifies the token and checks the administrator role for protected operations.',
    'Helmet sets security headers. Login and public form routes apply rate limits and validation. Public forms check for duplicate submissions and verify Turnstile challenges.',
    'Authorized upload routes use Cloudinary for image storage.'
  ],
  architecture: valluvamArchitecture,
  contributionTitle: 'Solo full-stack engineering contributions',
  contributions: [
    contribution('Public frontend', 'Built the public React application, routing, responsive navigation and English and Tamil interface.', [
      ['3f86e56', 'Frontend structure'], ['2be5241', 'Mobile navigation'], ['9043283', 'English and Tamil']
    ]),
    contribution('Backend and database', 'Built the Express backend, Mongoose schemas, and REST APIs for content and submissions.', [
      ['04f3975', 'MongoDB foundation'], ['2c41f63', 'Events API'], ['0ce6d36', 'Gallery model and API']
    ]),
    contribution('Administration and publishing', 'Built the admin shell, database-backed dashboard and interfaces for events and organization settings.', [
      ['ef1ee93', 'Admin layout'], ['a845e50', 'Dashboard statistics'], ['971fb25', 'Event management'], ['3909e26', 'Settings management']
    ]),
    contribution('Security and deployment', 'Implemented JWT admin authentication, rate limiting, security headers and the Netlify Functions adapter.', [
      ['007da63', 'JWT authentication'], ['a6d50e1', 'Login rate limit'], ['23c546e', 'Helmet headers'], ['64ec5be', 'Netlify adapter']
    ])
  ],
  stack: {
    Frontend: ['React 19', 'Vite', 'React Router', 'Tailwind CSS'],
    Backend: ['Node.js', 'Express.js', 'REST API'],
    Database: ['MongoDB', 'Mongoose'],
    'Authentication and security': ['JWT', 'bcrypt', 'Helmet', 'Rate limiting', 'Input validation'],
    Integrations: ['Cloudinary', 'Cloudflare Turnstile'],
    Deployment: ['Netlify', 'Netlify Functions']
  },
  verification: {
    title: 'Testing & Validation',
    summary: 'The committed suite passed 35 of 35 API checks using an isolated local MongoDB database and a Turnstile test double.',
    checks: [
      'Vite production build succeeded with a bundle-size warning. Lint succeeded with existing warnings.',
      'Playwright verified sign-in, event creation and publication, mobile navigation, gallery keyboard dismissal and Tamil language switching.',
      'The live homepage and About page returned HTTP 200. The public health endpoint reported healthy with MongoDB connected.',
      'The audit verified the source revision on main. The exact Netlify deployment revision remains unverified.'
    ],
    links: [
      { label: 'Committed API test suite', url: `${auditedSource}/server/tests/api.test.js` },
      { label: 'React routing source', url: `${auditedSource}/client/src/App.jsx` },
      { label: 'Express application source', url: `${auditedSource}/server/src/app.js` },
      { label: 'Public health endpoint', url: `${valluvamWebsite}api/health` }
    ]
  },
  limitations: [
    'The audited CORS callback accepts origins beyond its allowlist. Enforcing the intended origin policy is a potential hardening step.',
    'The client stores Bearer tokens in local storage. Session storage and token exposure merit review as part of future hardening.',
    'Live Cloudinary uploads and live Turnstile verification were outside the local audit.',
    'Support is informational. The audited implementation has no online payment processing.'
  ]
};
