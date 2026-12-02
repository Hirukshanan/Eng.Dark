import { lazy, Suspense, useState, useEffect } from 'react';
import ProjectDetails from './pages/ProjectDetails';

import {
  HashRouter,
  Routes,
  Route,
  Navigate
} from 'react-router-dom';

import Navbar from './components/Navbar';
import NeuralField from './components/NeuralField';

import Home from './pages/Home';
import About from './pages/About';
import Projects from './pages/Projects';
import Awards from './pages/Awards';
import Gallery from './pages/Gallery';
import DarkX from './pages/DarkX';
import Contact from './pages/Contact';

import './App.css';

const Skills = lazy(() => import('./pages/Skills'));

function App() {

  const [mode, setMode] = useState(() => {
    return localStorage.getItem('portfolioMode') === 'professional'
      ? 'professional'
      : 'experience';
  });

  useEffect(() => {
    localStorage.setItem('portfolioMode', mode);
  }, [mode]);

  return (
    <HashRouter>

      <div className={`portfolio ${mode}-mode`}>

        {/* Global neural background */}

        {mode === 'experience' && (
          <div
            className="page-neural-bg"
            aria-hidden="true"
          >
            <NeuralField />
          </div>
        )}

        <Navbar mode={mode} setMode={setMode} />

        <Routes>

          <Route
            path="/"
            element={<Navigate to="/home" replace />}
          />

          <Route
            path="/home"
            element={<Home mode={mode} />}
          />

          <Route path="/about" element={<About mode={mode} />} />
          <Route path="/projects" element={<Projects mode={mode} />} />
          <Route path="/skills" element={<Suspense fallback={<main className="home"><p>Loading skills…</p></main>}><Skills mode={mode} /></Suspense>} />
          <Route path="/awards" element={<Awards />} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/darkx" element={<DarkX mode={mode} />} />
          <Route path="/contact" element={<Contact mode={mode} />} />
          <Route
            path="/projects/:id"
            element={<ProjectDetails mode={mode} />}
          />

          <Route
            path="*"
            element={<Navigate to="/home" replace />}
          />

        </Routes>

      </div>

    </HashRouter>
  );
}

export default App;