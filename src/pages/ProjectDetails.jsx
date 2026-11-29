import { useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';

import {
  ArrowLeft,
  ArrowRight,
  Gamepad2,
  Globe,
  Network,
  ScanText,
  ShoppingCart,
  Layers,
  Code2,
  FileText,
  Images
} from 'lucide-react';

import projects from '../data/projects';

const projectIcons = {
  'Game Development': Gamepad2,
  'Full Stack': Globe,
  'Networking': Network,
  'Mobile & AI': ScanText,
  'Web Development': ShoppingCart
};

function ProjectDetails({ mode }) {

  const { id } = useParams();

  const isExperience = mode === 'experience';

  const projectIndex = projects.findIndex(
    item => item.id === id
  );

  const project = projects[projectIndex];

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  if (!project) {
    return (
      <main className="project-details-page">

        <h1>Project not found</h1>

        <Link to="/projects" className="secondary-button">
          <ArrowLeft size={18} />
          Back to Projects
        </Link>

      </main>
    );
  }

  const Icon = projectIcons[project.category] || Layers;

  const previousProject = projects[projectIndex - 1];
  const nextProject = projects[projectIndex + 1];

  return (
    <main className="project-details-page">

      {/* Back navigation */}

      <div className="detail-navigation">

        <Link to="/projects" className="back-to-projects">
          <ArrowLeft size={18} />
          Back to Project Vault
        </Link>

        {isExperience && (
          <span className="detail-archive">
            ARCHIVE //{' '}
            {String(projectIndex + 1).padStart(2, '0')}
          </span>
        )}

      </div>

      {/* Project banner */}

      <section className="detail-banner">

        <div className="detail-banner-icon">
          <Icon size={100} strokeWidth={1} />
        </div>

        <div className="detail-banner-label">
          {isExperience
            ? 'PROJECT MEDIA // ARCHIVE'
            : 'PROJECT SHOWCASE'}
        </div>

      </section>

      {/* Project heading */}

      <div className="detail-heading">

        <div className="project-category">
          {project.category}
        </div>

        <h1>{project.title}</h1>

        {project.status && (
          <span className="detail-status">
            <span className="status-dot" />
            {project.status}
          </span>
        )}

        <p>{project.description}</p>

      </div>

      {/* Project information */}

      <div className="detail-grid">

        <section className="detail-panel">

          <div className="detail-panel-heading">
            <FileText size={22} />
            <h2>Project Overview</h2>
          </div>

          <p>{project.description}</p>

        </section>

        <section className="detail-panel">

          <div className="detail-panel-heading">
            <Code2 size={22} />
            <h2>Technology Stack</h2>
          </div>

          <div className="detail-technologies">

            {project.technologies.map(technology => (
              <span key={technology}>
                {technology}
              </span>
            ))}

          </div>

        </section>

        <section className="detail-panel detail-media">

          <div className="detail-panel-heading">
            <Images size={22} />
            <h2>Project Screenshots</h2>
          </div>

          <div className="media-placeholder">
            <Images size={38} strokeWidth={1.2} />
            <p>Project media coming soon.</p>
          </div>

        </section>

      </div>

      {/* Previous and next project */}

      <div className="detail-pagination">

        {previousProject && (
          <Link
            to={`/projects/${previousProject.id}`}
            className="project-page-link"
          >
            <ArrowLeft size={22} />

            <div>
              <small>PREVIOUS PROJECT</small>
              <strong>{previousProject.title}</strong>
            </div>
          </Link>
        )}

        {nextProject && (
          <Link
            to={`/projects/${nextProject.id}`}
            className="project-page-link next-project"
          >
            <div>
              <small>NEXT PROJECT</small>
              <strong>{nextProject.title}</strong>
            </div>

            <ArrowRight size={22} />
          </Link>
        )}

      </div>

    </main>
  );
}

export default ProjectDetails;