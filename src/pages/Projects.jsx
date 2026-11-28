import { useState } from 'react';

import {
  Gamepad2,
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
  'Game Development': Gamepad2,
  'Full Stack': Globe,
  'Networking': Network,
  'Mobile & AI': ScanText,
  'Web Development': ShoppingCart,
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

      {/* Page heading */}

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

      {/* Project overview */}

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
            className={
              category === item ? 'selected' : ''
            }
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

      {/* Project cards */}

      <section className="projects-grid">

        {filteredProjects.map(project => {

          const Icon =
            projectIcons[project.category] || Layers;

          return (
            <article
              key={project.id}
              className="project-card"
            >

              {/* Project visual */}

              <div className="project-visual">

                {isExperience && (
                  <span className="project-archive">
                    ARCHIVE //
                    {' '}
                    {String(
                      projects.indexOf(project) + 1
                    ).padStart(2, '0')}
                  </span>
                )}

                {project.featured && (
                  <span className="featured-project">
                    <Star size={12} />
                    Featured
                  </span>
                )}

                <div className="project-visual-icon">
                  <Icon size={65} strokeWidth={1.3} />
                </div>

                {project.status && (
                  <span className="project-status">
                    {project.status}
                  </span>
                )}

              </div>

              {/* Project information */}

              <div className="project-content">

                <div className="project-category">
                  {project.category}
                </div>

                <h2>{project.title}</h2>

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

                  <span className="project-pending">
                    Detailed showcase coming soon
                  </span>

                  <ArrowUpRight
                    size={20}
                    aria-hidden="true"
                  />

                </div>

              </div>

            </article>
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