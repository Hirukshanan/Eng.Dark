import { useState } from 'react';

import {
  Gamepad2,
  Server,
  Globe,
  Network,
  ScanText,
  ShoppingCart,
  ArrowUpRight,
  Layers,
  Star
} from 'lucide-react';

import { Link } from 'react-router-dom';
import projects from '../data/projects';

const projectIcons = {
  'Software Engineering': Server,
  'Game Development': Gamepad2,
  'Full Stack': Globe,
  'Networking': Network,
  'Mobile & AI': ScanText,
  'Web Development': ShoppingCart
};

const categories = [
  'All',
  ...new Set(projects.map(project => project.category))
];

function Projects({ mode }) {

  const isExperience = mode === 'experience';

  const [category, setCategory] = useState('All');

  const filteredProjects = projects.filter(
    project =>
      category === 'All' ||
      project.category === category
  );

  return (
    <main className="projects-page">

      <div className="projects-heading">

        <div className="mode-status">
          {isExperience
            ? '03 // PROJECT VAULT'
            : 'MY PORTFOLIO'}
        </div>

        <h1>
          Ideas made <span>real.</span>
        </h1>

        <p>
          Exploring ideas, solving problems and
          building meaningful digital experiences.
        </p>

      </div>

      {/* Vault information */}

      {isExperience && (
        <div className="vault-status">

          <div className="vault-status-item">
            <Layers size={18} />

            <div>
              <small>PROJECT ARCHIVES</small>

              <strong>
                {String(projects.length).padStart(2, '0')}
              </strong>
            </div>
          </div>

          <div className="vault-status-item">
            <Star size={18} />

            <div>
              <small>FEATURED PROJECTS</small>

              <strong>
                {String(
                  projects.filter(p => p.featured).length
                ).padStart(2, '0')}
              </strong>
            </div>
          </div>

          <div className="vault-online">
            <span className="status-dot" />
            VAULT ONLINE
          </div>

        </div>
      )}

      {/* Category filtering */}

      <div
        className="project-filters"
        aria-label="Filter projects"
      >

        {categories.map(item => (
          <button
            key={item}
            className={category === item ? 'selected' : ''}
            aria-pressed={category === item}
            onClick={() => setCategory(item)}
          >
            {item}
          </button>
        ))}

      </div>

      <div className="project-results" aria-live="polite">
        {filteredProjects.length} projects found
      </div>

      {/* Clickable project cards */}

      <section className="projects-grid">

        {filteredProjects.map(project => {

          const Icon =
            projectIcons[project.category] || Layers;
          const cover = project.flagship ? project.cover : null;
          const artwork = project.cover ?? project.artwork;

          return (
            <Link
              key={project.id}
              to={`/projects/${project.id}`}
              className={project.flagship ? 'project-card project-card--flagship' : 'project-card'}
              aria-label={`Explore ${project.title}`}
            >

              <div className={cover ? 'project-visual project-visual--cover' : 'project-visual'}>

                {cover ? (
                  <figure className="project-cover">
                    <img
                      src={cover.src}
                      alt={cover.alt}
                      width={cover.width}
                      height={cover.height}
                      loading="lazy"
                      decoding="async"
                    />
                    {cover.caption && <figcaption>{cover.caption}</figcaption>}
                  </figure>
                ) : artwork ? (
                  <img
                    src={artwork.src}
                    alt={artwork.alt}
                    width={artwork.width}
                    height={artwork.height}
                    loading="lazy"
                    decoding="async"
                  />
                ) : (
                  <div className="project-visual-icon">
                    <Icon size={65} strokeWidth={1.3} />
                  </div>
                )}

                {isExperience && (
                  <span className="project-archive">
                    ARCHIVE //{' '}
                    {String(
                      projects.indexOf(project) + 1
                    ).padStart(2, '0')}
                  </span>
                )}

                {project.featured && (
                  <span className="featured-project">
                    <Star size={12} />
                    {project.flagship ? 'Flagship project' : 'Featured'}
                  </span>
                )}

                {project.status && (
                  <span className="project-status">
                    {project.status}
                  </span>
                )}

              </div>

              <div className="project-content">

                <div className="project-category">
                  {project.category}
                </div>

                <h2>{project.title}</h2>
                {project.subtitle && (
                  <p className="project-subtitle">{project.subtitle}</p>
                )}
                {project.role && project.collaboration && (
                  <p className="project-subtitle">{project.role} on a {project.collaboration}</p>
                )}

                <p className="project-description">
                  {project.description}
                </p>

                <div className="project-technologies">

                  {project.technologies.map(technology => (
                    <span key={technology}>
                      {technology}
                    </span>
                  ))}

                </div>

                <div className="project-footer">

                  <span className="explore-project">
                    {isExperience
                      ? 'Access Project Archive'
                      : 'View Project Details'}
                  </span>

                  <ArrowUpRight size={20} />

                </div>

              </div>

            </Link>
          );
        })}

      </section>

      <div className="project-contact">

        <p>Interested in my work?</p>

        <Link to="/contact" className="secondary-button">
          Let's connect
          <ArrowUpRight size={16} />
        </Link>

      </div>

    </main>
  );
}

export default Projects;
