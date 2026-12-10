import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

import {
  FolderCode,
  BriefcaseBusiness,
  Mail,
  ArrowUpRight
} from 'lucide-react';

import profile from '../data/profile';
import projects from '../data/projects';

const selectedWork = {
  riven: { role: 'Backend Developer', highlight: 'Built APIs and isolated retailer data for a competitor price tracker.' },
  'taskflow-pro': { role: 'Dockerization & Workspace Development', highlight: 'Containerized the app and built team workspaces and invitations.' },
  valluvam: { role: 'Solo Full-Stack Developer', highlight: 'Built a bilingual website and CMS for a local nonprofit.' },
};

const selectedProjects = projects.filter(({ id }) => Object.hasOwn(selectedWork, id));

function Home({ mode }) {
  const isExperience = mode === 'experience';
  const portrait = useRef(null);

  useEffect(() => {
    if (!isExperience) return;
    const element = portrait.current;
    let onscreen = true;
    const update = () => element.classList.toggle('portrait-paused', !onscreen || document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      onscreen = entry.isIntersecting;
      update();
    });
    observer.observe(element);
    document.addEventListener('visibilitychange', update);
    update();
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', update);
      element.classList.remove('portrait-paused');
    };
  }, [isExperience]);

  const availability = profile.openToWork && (
    <div className="availability">
      <span className="status-dot" />
      {profile.availabilityLabel}
    </div>
  );
  const photo = (
    <img
      src={`${import.meta.env.BASE_URL}profile.jpg`}
      alt={profile.name}
      width={1254}
      height={1254}
      className="profile-image"
    />
  );

  return (
    <main className="home">
      <section className="hero">
        {!isExperience && (
          <div className="professional-portrait">
            {photo}
            {availability}
          </div>
        )}

        {/* Personal information */}
        <div className="hero-content">

          {isExperience && availability}

          {isExperience && <div className="mode-status">IDENTITY // 001</div>}

          <h1 className="hero-name">
            Logachandran
            <span>Hirukshanan</span>
          </h1>

          <h2 className="hero-role">
            {profile.role}
          </h2>

          <div className="hero-education">
            {profile.university}
            {isExperience && <><br />{profile.degree}</>}
          </div>

          {isExperience && <p className="hero-tagline">{profile.tagline}</p>}

          <p className="hero-introduction">
            {isExperience ? profile.introduction : 'I build backend APIs and full-stack applications.'}
          </p>

          <div className="hero-actions">
            <Link to="/projects" className="primary-button">
              View Projects
              <ArrowUpRight size={18} />
            </Link>

            <Link to="/contact" className="secondary-button">
              Contact Me
            </Link>
          </div>

          <div className="social-links">
            <a
              href={profile.social.github}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub"
              title="GitHub"
            >
              <FolderCode size={22} />
            </a>

            <a
              href={profile.social.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn"
              title="LinkedIn"
            >
              <BriefcaseBusiness size={22} />
            </a>

            <a
              href={`mailto:${profile.social.email}`}
              aria-label="Email"
              title="Email"
            >
              <Mail size={22} />
            </a>
          </div>

        </div>

        {isExperience && (
          <div className="hero-visual" ref={portrait}>
            <div className="portrait-frame">
              <div className="hud-corner top-left" />
              <div className="hud-corner top-right" />
              <div className="hud-corner bottom-left" />
              <div className="hud-corner bottom-right" />

              <span className="hud-text hud-top-left">
                IDENTITY // 001
              </span>

              <span className="hud-text hud-top-right">
                ● ONLINE
              </span>

              <span className="hud-text hud-bottom-left">
                AI / ML
              </span>

              <span className="hud-text hud-bottom-right">
                SYSTEM ACTIVE
              </span>

              <div className="scan-line" />
              <div className="portrait-ring">{photo}</div>
              <div className="portrait-label">
                ENG.DARK // IDENTITY
              </div>
            </div>
          </div>
        )}

      </section>

      {!isExperience && (
        <section className="hero-selected-work" aria-labelledby="hero-selected-work-heading">
          <h2 id="hero-selected-work-heading">Selected work</h2>
          <ul>
            {selectedProjects.map(({ id, title, artwork }) => (
              <li key={id}>
                <Link to={`/projects/${id}`} aria-labelledby={`selected-${id}`}>
                  <img src={artwork.src} alt={artwork.alt} width={artwork.width} height={artwork.height} loading="lazy" />
                  <div className="selected-work-copy">
                    <h3 id={`selected-${id}`}>{title} <ArrowUpRight size={17} aria-hidden="true" /></h3>
                    <p className="selected-work-role">{selectedWork[id].role}</p>
                    <p>{selectedWork[id].highlight}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}

export default Home;
