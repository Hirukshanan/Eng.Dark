import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import ProjectArchitecture from './ProjectArchitecture';
import ProjectDatabaseDiagram from './ProjectDatabaseDiagram';
import ProjectSecurityDemo from './ProjectSecurityDemo';

function ScreenshotGallery({ images, caption }) {
  const [selected, setSelected] = useState(0);
  const groups = [...new Set(images.map(image => image.group).filter(Boolean))];
  const [group, setGroup] = useState(groups[0]);
  const thumbnails = useRef([]);
  const visibleImages = group ? images.filter(image => image.group === group) : images;
  const { title, description, image } = visibleImages[selected];
  const portrait = image.height > image.width;

  function wrapped(index) {
    return (index + visibleImages.length) % visibleImages.length;
  }

  function handleThumbnailKey(event, index) {
    const destinations = {
      ArrowLeft: wrapped(index - 1),
      ArrowRight: wrapped(index + 1),
      Home: 0,
      End: visibleImages.length - 1
    };
    if (!Object.hasOwn(destinations, event.key)) return;

    event.preventDefault();
    const destination = destinations[event.key];
    setSelected(destination);
    thumbnails.current[destination].focus();
  }

  return (
    <section className="detail-panel" aria-labelledby="case-gallery-heading">
      <h2 id="case-gallery-heading">Application showcase</h2>
      {groups.length > 0 && (
        <div className="case-gallery-groups" role="group" aria-label="Screenshot groups">
          {groups.map(label => (
            <button
              key={label}
              type="button"
              aria-pressed={group === label}
              onClick={() => {
                setGroup(label);
                setSelected(0);
              }}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      <figure className="case-screenshot">
        <div className={portrait ? 'case-gallery-stage case-gallery-stage--portrait' : 'case-gallery-stage'}>
          <img key={image.src} {...image} loading="lazy" decoding="async" />
        </div>
        <figcaption aria-live="polite" aria-atomic="true">
          <h3>{title}</h3>
          <p>{description}</p>
        </figcaption>
      </figure>
      <p className="case-caption">{caption}</p>

      <div className="case-gallery-toolbar">
        <div className="case-gallery-navigation" role="group" aria-label="Screenshot navigation">
          <button type="button" disabled={visibleImages.length < 2} onClick={() => setSelected(index => wrapped(index - 1))}>
            <ArrowLeft size={16} aria-hidden="true" /> Previous
          </button>
          <span>{selected + 1} of {visibleImages.length}</span>
          <button type="button" disabled={visibleImages.length < 2} onClick={() => setSelected(index => wrapped(index + 1))}>
            Next <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
        <a className="case-link" href={image.src} target="_blank" rel="noreferrer">
          Full-size image (new tab) <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </div>

      <div className="case-gallery-thumbnails" role="group" aria-label="Screenshot thumbnails">
        {visibleImages.map(({ image: preview, title: label }, index) => (
          <button
            key={preview.src}
            ref={element => { thumbnails.current[index] = element; }}
            type="button"
            aria-label={`Show ${label}`}
            aria-pressed={selected === index}
            onClick={() => setSelected(index)}
            onKeyDown={event => handleThumbnailKey(event, index)}
            tabIndex={selected === index ? 0 : -1}
          >
            <img
              src={preview.src}
              alt=""
              width={preview.width}
              height={preview.height}
              loading="lazy"
              decoding="async"
            />
          </button>
        ))}
      </div>
    </section>
  );
}

function EngineeringFlow({ section }) {
  return (
    <section className="detail-panel case-engineering-flow" aria-label={section.title}>
      <h2>{section.title}</h2>
      <p>{section.intro}</p>
      {section.flows.map(({ label, steps }) => (
        <div key={label} className="case-flow-track">
          <h3>{label}</h3>
          <ol className="case-flow" aria-label={label}>
            {steps.map((step, index) => (
              <li key={step}>
                {step}
                {index < steps.length - 1 && <ArrowRight size={15} aria-hidden="true" />}
              </li>
            ))}
          </ol>
        </div>
      ))}
      <p>{section.note}</p>
      {section.links && (
        <div className="database-sources">
          {section.links.map(({ label, url }) => (
            <a key={url} className="case-link" href={url}>
              {label} <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          ))}
        </div>
      )}
    </section>
  );
}

export default function ProjectCaseStudy({ project }) {
  const {
    gallery, screenshotCaption, features, architecture, database, securityDemo,
    contributions = project.contributions, contributionTitle, stack, limitations,
    problem, objectives, engineeringFlows, decisions, plannedArchitecture, verification, InteractiveDemo,
    stackTitle = 'Technology stack'
  } = project.caseStudy;

  return (
    <div className="project-case-study">
      <section className="detail-panel" aria-labelledby="case-overview-heading">
        <h2 id="case-overview-heading">Project overview</h2>
        <p className="case-overview">{project.overview}</p>
        {problem && objectives && (
          <div className="case-project-goals">
            <div>
              <h3>Problem statement</h3>
              <p>{problem}</p>
            </div>
            <div>
              <h3>Objectives</h3>
              <ul className="case-list">
                {objectives.map(objective => <li key={objective}>{objective}</li>)}
              </ul>
            </div>
          </div>
        )}
      </section>

      <ScreenshotGallery images={gallery} caption={screenshotCaption} />

      <section className="detail-panel" aria-labelledby="case-features-heading">
        <h2 id="case-features-heading">Key project features</h2>
        <ul className="detail-features case-features">
          {features.map(({ title, description }) => (
            <li key={title}>
              <h3>{title}</h3>
              <p>{description}</p>
            </li>
          ))}
        </ul>
      </section>

      {architecture && <ProjectArchitecture architecture={architecture} />}
      {plannedArchitecture && <ProjectArchitecture architecture={plannedArchitecture} />}
      {database && <ProjectDatabaseDiagram database={database} />}
      {securityDemo && <ProjectSecurityDemo demo={securityDemo} />}
      {engineeringFlows?.map(section => <EngineeringFlow key={section.title} section={section} />)}

      <section className="detail-panel" aria-labelledby="case-contributions-heading">
        <h2 id="case-contributions-heading">{contributionTitle ?? 'My contributions'}</h2>
        <div className="case-columns">
          {contributions.map(({ title, description, points, evidence, url }) => (
            <article key={title} className="case-contribution">
              <h3>{title}</h3>
              {points ? (
                <ul className="case-list">
                  {points.map(point => <li key={point}>{point}</li>)}
                </ul>
              ) : <p>{description}</p>}
              <a className="case-link" href={url}>
                {evidence} <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            </article>
          ))}
        </div>
      </section>

      <section className="detail-panel" aria-labelledby="case-stack-heading">
        <h2 id="case-stack-heading">{stackTitle}</h2>
        <dl className="case-columns case-stack">
          {Object.entries(stack).map(([purpose, tools]) => (
            <div key={purpose}>
              <dt>{purpose}</dt>
              <dd className="detail-technologies">
                {tools.map(tool => <span key={tool}>{tool}</span>)}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {verification && (
        <section className="detail-panel" aria-labelledby="case-verification-heading">
          <h2 id="case-verification-heading">Simulation verification</h2>
          <p className="case-overview">{verification.summary}</p>
          <ul className="case-list">
            {verification.checks.map(check => <li key={check}>{check}</li>)}
          </ul>
          <div className="database-sources">
            {verification.links.map(({ label, url }) => (
              <a key={url} className="case-link" href={url}>
                {label} <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            ))}
          </div>
        </section>
      )}
      {InteractiveDemo && <InteractiveDemo />}

      {decisions && (
        <section className="detail-panel" aria-labelledby="case-decisions-heading">
          <h2 id="case-decisions-heading">Engineering challenges and decisions</h2>
          <ul className="detail-features case-features">
            {decisions.map(({ title, description }) => (
              <li key={title}>
                <h3>{title}</h3>
                <p>{description}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="detail-panel" aria-labelledby="case-limitations-heading">
        <h2 id="case-limitations-heading">Current limitations</h2>
        <ul className="case-list">
          {limitations.map(limitation => <li key={limitation}>{limitation}</li>)}
        </ul>
      </section>
    </div>
  );
}
