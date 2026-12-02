import { useState } from 'react';

import {
  GraduationCap,
  Code2,
  Users,
  Trophy,
  ChevronRight
} from 'lucide-react';

import profile from '../data/profile';
import journey from '../data/about';

const icons = {
  education: GraduationCap,
  code: Code2,
  community: Users,
  sports: Trophy
};

function About({ mode }) {
  const isExperience = mode === 'experience';

  const [selected, setSelected] = useState(0);

  const current = journey[selected];
  const CurrentIcon = icons[current.icon];

  return (
    <main className="about-page">

      {/* Page heading */}

      <div className="about-heading">

        <div className="mode-status">
          {isExperience
            ? '02 // IDENTITY CHAMBER'
            : 'ABOUT ME'}
        </div>

        <h1>
          Beyond the <span>Code.</span>
        </h1>

        <p>
          Every experience shapes the engineer I am becoming. {profile.availabilityLabel}.
        </p>

      </div>

      {/* Experience Mode */}

      {isExperience ? (

        <section className="journey-layout">

          {/* Journey navigation */}

          <div className="journey-navigation">

            <div className="journey-caption">
              PERSONAL JOURNEY // SELECT CHAPTER
            </div>

            {journey.map((item, index) => {

              const Icon = icons[item.icon];

              return (
                <button
                  key={item.id}
                  className={`journey-button ${
                    selected === index ? 'selected' : ''
                  }`}
                  onClick={() => setSelected(index)}
                  aria-pressed={selected === index}
                >

                  <div className="journey-icon">
                    <Icon size={24} />
                  </div>

                  <div className="journey-button-text">
                    <small>CHAPTER {item.chapter}</small>
                    <h3>{item.title}</h3>
                    <p>{item.period}</p>
                  </div>

                  <ChevronRight size={18} />

                </button>
              );
            })}

          </div>

          {/* Selected chapter */}

          <article
            key={current.id}
            className="journey-detail"
            aria-live="polite"
          >

            <div className="chapter-header">
              <span>IDENTITY ARCHIVE</span>
              <span>{current.chapter} / 04</span>
            </div>

            <div className="chapter-icon">
              <CurrentIcon size={48} strokeWidth={1.4} />
            </div>

            <div className="chapter-period">
              {current.period}
            </div>

            <h2>{current.title}</h2>

            <p className="chapter-description">
              {current.description}
            </p>

            <div className="chapter-divider" />

            <p className="chapter-details">
              {current.details}
            </p>

            <div className="chapter-footer">
              <span className="status-dot" />
              ARCHIVE ACCESSED
            </div>

          </article>

        </section>

      ) : (

        /* Professional Mode */

        <section className="professional-timeline">

          {journey.map(item => {

            const Icon = icons[item.icon];

            return (
              <article
                key={item.id}
                className="timeline-entry"
              >

                <div className="timeline-icon">
                  <Icon size={24} />
                </div>

                <div className="timeline-content">

                  <span className="chapter-period">
                    {item.period}
                  </span>

                  <h2>{item.title}</h2>

                  <p>{item.description}</p>

                  <p>{item.details}</p>

                </div>

              </article>
            );
          })}

        </section>

      )}

    </main>
  );
}

export default About;