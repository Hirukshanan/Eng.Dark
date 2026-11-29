import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import ProjectArchitecture from './ProjectArchitecture';
import ProjectDatabaseDiagram from './ProjectDatabaseDiagram';
import ProjectSecurityDemo from './ProjectSecurityDemo';

function ScreenshotGallery({ images, caption }) {
  const [selected, setSelected] = useState(0);
  const thumbnails = useRef([]);
  const { title, description, image } = images[selected];
  const portrait = image.height > image.width;

  function wrapped(index) {
    return (index + images.length) % images.length;
  }

  function handleThumbnailKey(event, index) {
    const destinations = {
      ArrowLeft: wrapped(index - 1),
      ArrowRight: wrapped(index + 1),
      Home: 0,
      End: images.length - 1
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
          <button type="button" onClick={() => setSelected(index => wrapped(index - 1))}>
            <ArrowLeft size={16} aria-hidden="true" /> Previous
          </button>
          <span>{selected + 1} of {images.length}</span>
          <button type="button" onClick={() => setSelected(index => wrapped(index + 1))}>
            Next <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
        <a className="case-link" href={image.src} target="_blank" rel="noreferrer">
          Full-size image (new tab) <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </div>

      <div className="case-gallery-thumbnails" role="group" aria-label="Screenshot thumbnails">
        {images.map(({ image: preview, title: label }, index) => (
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

export default function ProjectCaseStudy({ project }) {
  const { gallery, screenshotCaption, features, architecture, database, securityDemo, contributions, stack, limitations } = project.caseStudy;

  return (
    <div className="project-case-study">
      <section className="detail-panel" aria-labelledby="case-overview-heading">
        <h2 id="case-overview-heading">Project overview</h2>
        <p className="case-overview">{project.overview}</p>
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
      {database && <ProjectDatabaseDiagram database={database} />}
      {securityDemo && <ProjectSecurityDemo demo={securityDemo} />}

      <section className="detail-panel" aria-labelledby="case-contributions-heading">
        <h2 id="case-contributions-heading">My contributions</h2>
        <div className="case-columns">
          {contributions.map(({ title, points, evidence, url }) => (
            <article key={title} className="case-contribution">
              <h3>{title}</h3>
              <ul className="case-list">
                {points.map(point => <li key={point}>{point}</li>)}
              </ul>
              <a className="case-link" href={url}>
                {evidence} <ArrowUpRight size={16} aria-hidden="true" />
              </a>
            </article>
          ))}
        </div>
      </section>

      <section className="detail-panel" aria-labelledby="case-stack-heading">
        <h2 id="case-stack-heading">Technology stack</h2>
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

      <section className="detail-panel" aria-labelledby="case-limitations-heading">
        <h2 id="case-limitations-heading">Current limitations</h2>
        <ul className="case-list">
          {limitations.map(limitation => <li key={limitation}>{limitation}</li>)}
        </ul>
      </section>
    </div>
  );
}
