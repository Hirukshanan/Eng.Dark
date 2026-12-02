import { lazy, Suspense, useEffect, useState } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Navbar from './components/Navbar';
import NeuralField from './components/NeuralField';
import RouteBoundary from './components/RouteBoundary';
import Home from './pages/Home';
import { publicSections } from './data/visibility';
import { usePageMetadata } from './lib/pageMetadata';
import './App.css';

const About = lazy(() => import('./pages/About'));
const Projects = lazy(() => import('./pages/Projects'));
const ProjectDetails = lazy(() => import('./pages/ProjectDetails'));
const Skills = lazy(() => import('./pages/Skills'));
const DarkX = lazy(() => import('./pages/DarkX'));
const Contact = lazy(() => import('./pages/Contact'));
const Awards = lazy(() => import('./pages/Awards'));
const Gallery = lazy(() => import('./pages/Gallery'));

const pageMetadata = {
  '/home': [null],
  '/about': ['About', 'Meet the computer engineering undergraduate behind Eng.Dark.'],
  '/projects': ['Project Vault', 'Explore eight engineering projects, with screenshots, implementation evidence and interactive demos.'],
  '/skills': ['Technical Skills', 'Browse technical skills and the project evidence connected to them.'],
  '/darkx': ['DarkX', 'Explore the portfolio through an evidence-grounded assistant.'],
  '/contact': ['Contact', 'See internship availability and contact options for professional inquiries.'],
  '/awards': ['Awards'],
  '/gallery': ['Gallery']
};

function PageMetadata({ path }) {
  const [title, description] = pageMetadata[path] ?? [];
  usePageMetadata(title, description);
  return null;
}

function PortfolioRoutes({ mode }) {
  const { pathname } = useLocation();
  return (
    <div id="main-content" tabIndex={-1}>
      <RouteBoundary key={pathname}>
        <Suspense fallback={<main className="route-message" role="status">Loading page…</main>}>
          {!pathname.startsWith('/projects/') && <PageMetadata path={pathname} />}
          <Routes>
            <Route path="/" element={<Navigate to="/home" replace />} />
            <Route path="/home" element={<Home mode={mode} />} />
            <Route path="/about" element={<About mode={mode} />} />
            <Route path="/projects" element={<Projects mode={mode} />} />
            <Route path="/projects/:id" element={<ProjectDetails mode={mode} />} />
            <Route path="/skills" element={<Skills mode={mode} />} />
            <Route path="/darkx" element={<DarkX mode={mode} />} />
            <Route path="/contact" element={<Contact mode={mode} />} />
            {publicSections.awards && <Route path="/awards" element={<Awards />} />}
            {publicSections.gallery && <Route path="/gallery" element={<Gallery />} />}
            <Route path="*" element={<Navigate to="/home" replace />} />
          </Routes>
        </Suspense>
      </RouteBoundary>
    </div>
  );
}

function App() {
  const [mode, setMode] = useState(() =>
    localStorage.getItem('portfolioMode') === 'professional' ? 'professional' : 'experience'
  );

  useEffect(() => {
    localStorage.setItem('portfolioMode', mode);
  }, [mode]);

  return (
    <HashRouter>
      <div className={'portfolio ' + mode + '-mode'}>
        <a className="skip-link" href="#main-content" onClick={event => {
          event.preventDefault();
          document.getElementById('main-content').focus();
        }}>
          Skip to main content
        </a>
        {mode === 'experience' && (
          <div className="page-neural-bg" aria-hidden="true"><NeuralField /></div>
        )}
        <Navbar mode={mode} setMode={setMode} />
        <PortfolioRoutes mode={mode} />
      </div>
    </HashRouter>
  );
}

export default App;
