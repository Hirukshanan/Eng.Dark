import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';

const highlights = [
  'Solo Full-Stack Development',
  'Live Web Application',
  'Bilingual Experience — English & Tamil',
  'Community Contribution — Developed free of charge'
];

export function ValluvamOverview() {
  return (
    <section className="valluvam-highlights" aria-labelledby="valluvam-highlights-heading">
      <h3 id="valluvam-highlights-heading">Project Highlights</h3>
      <ul>
        {highlights.map(highlight => <li key={highlight}>{highlight}</li>)}
      </ul>
    </section>
  );
}

const models = [
  ['User', 'Administrator identity', ['name', 'email (unique)', 'password (bcrypt hash)', 'role']],
  ['Event', 'Event details, media references and publication state', ['title', 'date', 'location', 'image', 'imagePublicId', 'status (draft or published)']],
  ['Gallery', 'Photo album with a cover and category', ['title', 'coverImage', 'photos[] (embedded)', 'eventId (optional Event reference)']],
  ['Team', 'Ordered team profiles with an active flag', ['name', 'role', 'photo', 'displayOrder', 'active']],
  ['Support', 'Ordered support information with an active flag', ['title', 'description', 'displayOrder', 'active']],
  ['Settings', 'Treated as one organization-wide document by the app', ['organizationName', 'slogan', 'email', 'location']],
  ['Volunteer', 'Volunteer applications and review workflow', ['volunteerArea', 'availability', 'message', 'status']],
  ['Contact', 'Contact enquiries and review workflow', ['subject', 'message', 'preferredContactMethod', 'status']]
];

export function ValluvamDatabase() {
  return (
    <>
      <p className="case-overview">Eight application models with selected fields from the audited Mongoose schemas.</p>
      <ul className="case-columns valluvam-models">
        {models.map(([name, description, fields]) => (
          <li key={name} className="case-contribution">
            <h3>{name}</h3>
            <p>{description}</p>
            <ul className="case-list">{fields.map(field => <li key={field}><code>{field}</code></li>)}</ul>
          </li>
        ))}
      </ul>
      <div className="architecture-details valluvam-relationships">
        <p><strong>Gallery → embedded photos</strong> — One album stores zero or more photo documents in <code>photos[]</code>. Each stores its own <code>_id</code>, <code>imageUrl</code>, <code>publicId</code> and <code>order</code>.</p>
        <p><strong>Gallery → Event</strong> — Each album can reference zero or one event through <code>eventId</code>. An event can be referenced by multiple albums. It is a Mongoose reference without database foreign-key enforcement.</p>
      </div>
      <a className="case-link" href="https://github.com/Hirukshanan/Valluvam/tree/5ba4d5cb5c7804a9dd509249cbd27c59ed772e8b/server/src/models">
        Audited Mongoose schemas <ArrowUpRight size={16} aria-hidden="true" />
      </a>
    </>
  );
}

const stages = [
  ['Admin sign-in', 'Start with a synthetic administrator and a sample event.'],
  ['Authentication', 'The API verifies the password against the stored bcrypt hash and issues a JWT.'],
  ['Admin authorization', 'Protected routes verify the Bearer token, load the user and check the administrator role.'],
  ['Create event draft', 'The admin creates a draft. Express writes the draft to MongoDB and the public list excludes it.'],
  ['Publish event', 'The editor submits the published status to the protected event update endpoint.'],
  ['MongoDB persistence', 'Mongoose saves the published status in the event document.'],
  ['Public events page', 'The public list reads published events and displays the sample event.']
];

export function ValluvamPublication() {
  const [step, setStep] = useState(0);
  const last = stages.length - 1;
  const status = step < 3 ? 'No event' : step < 5 ? 'Draft' : 'Published';
  return (
    <section className="detail-panel" aria-labelledby="valluvam-publication-heading">
      <h2 id="valluvam-publication-heading">Event publication workflow</h2>
      <p className="case-overview">The protected editor saves draft or published events through the Express API. The public event list queries MongoDB for published events. The audit verified this flow through the local API and browser.</p>
      <a className="case-link" href="#case-gallery-heading" onClick={event => {
        event.preventDefault();
        document.getElementById('case-gallery-heading')?.scrollIntoView();
      }}>
        View application screenshot evidence
      </a>
      <div className="valluvam-publication">
        <p className="case-caption">Illustrative client-side demonstration with synthetic data. All steps run locally in this page.</p>
        <ol className="case-flow" aria-label="Publication steps">
          {stages.map(([label], index) => <li key={label} aria-current={index === step ? 'step' : undefined}>{label}</li>)}
        </ol>
        <div className="architecture-details valluvam-publication-detail" aria-live="polite">
          <h3>{stages[step][0]}</h3>
          <p>{stages[step][1]}</p>
          <dl className="valluvam-status">
            <div><dt>Sample event</dt><dd>Demo Reading Workshop</dd></div>
            <div><dt>Persisted status</dt><dd>{status}</dd></div>
            <div><dt>Public events list</dt><dd>{step === last ? 'Visible' : step === 5 ? 'Awaiting public read' : 'Hidden'}</dd></div>
          </dl>
        </div>
        <div className="case-gallery-navigation">
          <button type="button" disabled={step === 0} onClick={() => setStep(step - 1)}>Previous step</button>
          <button type="button" disabled={step === last} onClick={() => setStep(step + 1)}>Next step</button>
          <button type="button" onClick={() => setStep(0)}>Reset workflow</button>
        </div>
      </div>
    </section>
  );
}
