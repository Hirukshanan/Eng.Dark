import { useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';

import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Gamepad2,
  Server,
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
import caseStudies from '../data/projectCaseStudies';
import { usePageMetadata } from '../lib/pageMetadata';
import ProjectCaseStudy from '../components/ProjectCaseStudy';

const projectIcons = {
  'Software Engineering': Server,
  'Game Development': Gamepad2,
  'Full Stack': Globe,
  'Networking': Network,
  'Mobile & AI': ScanText,
  'Web Development': ShoppingCart
};

function ProjectGallery({ images }) {
  return (
    <div className="detail-gallery">
      {images.map(({ src, title, alt, width, height, animated, wide }) => {
        const image = <img src={src} alt={alt} width={width} height={height} loading="lazy" decoding="async" />;

        return animated ? (
          <details key={src} className="detail-shot detail-shot--animated">
            <summary>{title} (animated)</summary>
            {image}
          </details>
        ) : (
          <figure key={src} className={wide ? 'detail-shot detail-shot--wide' : 'detail-shot'}>
            {image}
            <figcaption>{title}</figcaption>
          </figure>
        );
      })}
    </div>
  );
}

function ProjectDetails({ mode }) {

  const { id } = useParams();

  const isExperience = mode === 'experience';

  const projectIndex = projects.findIndex(
    item => item.id === id
  );

  const project = projects[projectIndex];
  usePageMetadata(project?.title ?? "Project not found", project?.description);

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
  const { artwork } = project;
  const caseStudy = caseStudies[id];
  const subtitle = caseStudy?.subtitle || project.subtitle;
  const heroCaption = caseStudy?.heroCaption ?? caseStudy?.screenshotCaption;
  const heroImage = artwork && (
    <img
      className="detail-hero-art"
      {...artwork}
      fetchPriority="high"
      decoding="async"
    />
  );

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

      <header className={artwork ? 'detail-intro detail-intro--artwork' : 'detail-intro'}>
        {heroCaption && heroImage ? (
          <figure className="case-hero">
            {heroImage}
            <figcaption className="case-caption">{heroCaption}</figcaption>
          </figure>
        ) : heroImage}
        {!artwork && (
          <div className="detail-banner">
            <div className="detail-banner-icon">
              <Icon size={100} strokeWidth={1} />
            </div>
            <div className="detail-banner-label">
              {isExperience
                ? 'PROJECT MEDIA // ARCHIVE'
                : 'PROJECT SHOWCASE'}
            </div>
          </div>
        )}

        <div className="detail-heading">
          <div className="project-category">{project.category}</div>
          <h1>{project.title}</h1>
          {subtitle && (
            <p className="project-subtitle">{subtitle}</p>
          )}
          {caseStudy && project.role && (
            <p className="case-role">{project.role}{project.collaboration && ` on a ${project.collaboration}`}</p>
          )}
          {project.status && (
            <span className="detail-status">
              <span className="status-dot" />
              {project.status}
            </span>
          )}
          {!caseStudy && <p>{project.description}</p>}
          {(project.repository || project.website) && (
            <div className="detail-links">
              {project.repository && (
                <a className="secondary-button detail-repository" href={project.repository}>
                  GitHub repository <ArrowUpRight size={16} aria-hidden="true" />
                </a>
              )}
              {project.website && (
                <a className="secondary-button" href={project.website}>
                  {project.websiteLabel ?? 'Public website'} <ArrowUpRight size={16} aria-hidden="true" />
                </a>
              )}
              {project.auditedRevision && (
                <a className="case-link" href={`${project.repository}/tree/${project.auditedRevision}`}>
                  Audited revision <code>{project.auditedRevision.slice(0, 7)}</code>
                  <ArrowUpRight size={16} aria-hidden="true" />
                </a>
              )}
            </div>
          )}
        </div>
      </header>

      {caseStudy ? <ProjectCaseStudy key={id} project={project} caseStudy={caseStudy} /> : (
        <>
          {/* Project information */}

          <div className="detail-grid">

            <section className="detail-panel">

              <div className="detail-panel-heading">
                <FileText size={22} />
                <h2>Project Overview</h2>
              </div>

              <p>{project.overview || project.description}</p>

            </section>

            <section className="detail-panel">

              <div className="detail-panel-heading">
                <Code2 size={22} />
                <h2>Technology Stack</h2>
              </div>

              {project.specifications ? (
                <dl className="detail-specifications">
                  {Object.entries(project.specifications).map(([label, value]) => (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd>{value}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <div className="detail-technologies">
                  {project.technologies.map(technology => (
                    <span key={technology}>
                      {technology}
                    </span>
                  ))}
                </div>
              )}

            </section>

            {project.contributions ? (
              <section className="detail-panel detail-media">
                <div className="detail-panel-heading">
                  <Code2 size={22} aria-hidden="true" />
                  <h2>My contributions</h2>
                </div>
                <ul className="detail-features case-features">
                  {project.contributions.map(({ title, description, evidence, url }) => (
                    <li key={title}>
                      <h3>{title}</h3>
                      <p>{description}</p>
                      <a className="case-link" href={url}>
                        {evidence} <ArrowUpRight size={16} aria-hidden="true" />
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            ) : (
              <section className="detail-panel detail-media">
                <div className="detail-panel-heading">
                  <Images size={22} />
                  <h2>{project.gameplayGallery ? 'Gameplay gallery' : 'Project Screenshots'}</h2>
                </div>

                {project.gameplayGallery ? (
                  <ProjectGallery images={project.gameplayGallery} />
                ) : (
                  <div className="media-placeholder">
                    <Images size={38} strokeWidth={1.2} />
                    <p>Project media coming soon.</p>
                  </div>
                )}
              </section>
            )}

          </div>

          {project.features && (
            <section className="detail-panel detail-feature-panel">
              <div className="detail-panel-heading">
                <Gamepad2 size={22} aria-hidden="true" />
                <h2>Gameplay features</h2>
              </div>
              <ul className="detail-features">
                {project.features.map(({ title, description }) => (
                  <li key={title}>
                    <h3>{title}</h3>
                    <p>{description}</p>
                  </li>
                ))}
              </ul>
              {project.featureGallery && <ProjectGallery images={project.featureGallery} />}
            </section>
          )}

        </>
      )}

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
