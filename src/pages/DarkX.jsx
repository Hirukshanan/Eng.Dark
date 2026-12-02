import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowRight, ArrowUpRight, BrainCircuit, Copy, Network, RotateCcw, Send, Square, Trash2 } from 'lucide-react';
import { askDarkX, questionLimit, startingQuestions } from '../lib/darkx';
import './DarkX.css';

const modeNames = { graph: 'Graph Mode', static: 'Static Mode', ai: 'AI Mode', local: 'Local reply' };
const contributionLabels = {
  'Implemented by the developer': 'Individual work',
  'Team work': 'Team work',
  'Applied in the project': 'Techniques applied'
};
const contributionLine = /^(Implemented by the developer|Team work|Applied in the project) — ([^:]+):\s*(.+)$/u;

function EvidenceAnswer({ result, question }) {
  const paragraphs = result.answer.split('\n\n');
  const scope = paragraphs.filter(paragraph => paragraph.startsWith('Scope: '));
  const contributions = paragraphs.map(paragraph => contributionLine.exec(paragraph)).filter(Boolean);
  const prose = paragraphs.filter(paragraph => !scope.includes(paragraph) && !contributionLine.test(paragraph));
  const asksForScope = /\b(limitations?|constraints?|incomplete|pending|unverified)\b/i.test(question);
  const asksForDetail = /\b(architecture|technologies|tech stack|testing|tests?|verification|works?|process)\b|\bhow (?:does|did)\b/i.test(question);
  const project = result.projects.length === 1 ? result.projects[0] : null;
  const role = project?.role && /\b(role|contributions?)\b|\bwhat did (?:the developer|you) (?:build|implement)\b/i.test(question)
    ? project.role : null;
  const requestedTechnology = /\b(technologies|stack)\b/i.test(question)
    ? prose.find(paragraph => paragraph.startsWith('Technologies: ')) : null;
  const primary = asksForDetail && project
    ? requestedTechnology ?? prose.find(paragraph => !paragraph.startsWith(project.name + ': ') && !paragraph.startsWith('Technologies: '))
    : null;
  const lead = role ? null : primary ?? prose[0];
  const details = prose.filter(paragraph => paragraph !== lead);
  const groups = Object.entries(contributionLabels).flatMap(([label, heading]) => {
    const rows = contributions.filter(row => row[1] === label);
    return rows.length ? [{ heading, rows }] : [];
  });
  const boundaries = scope.map(paragraph => <p key={paragraph}><strong>Scope</strong> {paragraph.slice(7)}</p>);

  return <>
    {asksForScope && boundaries}
    {role ? <p><strong>{project.name}</strong> {role}</p> : lead && <p>{lead}</p>}
    {groups.map(({ heading, rows }) => <p className="dx-contribution-summary" key={heading}>
      <strong>{heading}</strong> {rows.slice(0, 2).map(row => row[2]).join(', ')}
    </p>)}
    {!asksForScope && boundaries}
    {!!(details.length || groups.length) && <details className="dx-details">
      <summary>Technical details</summary>
      {details.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
      {groups.map(({ heading, rows }) => <section key={heading}>
        <h3>{heading}</h3>
        <ul>{rows.map(row => <li key={row[0]}><strong>{row[2]}.</strong> {row[3]}</li>)}</ul>
      </section>)}
    </details>}
  </>;
}

function Sources({ sources }) {
  if (!sources.length) return null;
  return <details className="dx-sources">
    <summary>Sources <span>{sources.length}</span></summary>
    <ul>{sources.map(source => <li key={source.url}>
      {source.url.startsWith('#/') ? <Link to={source.url.slice(1)}>{source.label}</Link>
        : <a href={source.url} target="_blank" rel="noreferrer">{source.label} <ArrowUpRight size={13} aria-hidden="true" /></a>}
    </li>)}</ul>
  </details>;
}

function Answer({ result, question }) {
  const [copied, setCopied] = useState('');
  async function copy() {
    try {
      await navigator.clipboard.writeText(result.answer);
      setCopied('Copied');
    } catch {
      setCopied('Copy unavailable. Select the answer text to copy it.');
    }
  }
  return <article className="dx-answer">
    <header><span><BrainCircuit size={16} aria-hidden="true" /> DarkX</span><small>{result.kind === 'concept' ? 'Concept guide' : modeNames[result.mode]}</small></header>
    {result.ai_status === 'limited' && <p className="dx-note" role="status">AI ranking is at its limit. This answer uses live graph evidence.</p>}
    {result.ai_status === 'unavailable' && <p className="dx-note" role="status">AI ranking is unavailable. This answer uses live graph evidence.</p>}
    {result.ai_status === 'mock' && <p className="dx-note" role="status">Local test ranking used synthetic provider output.</p>}
    {result.mode === 'local' ? <>
      <p>{result.answer}</p>
      {result.kind === 'concept' && <p className="dx-note">General concept with a portfolio example. Project sources provide the implementation evidence.</p>}
    </> : <EvidenceAnswer result={result} question={question} />}
    {!!result.projects.length && <div className="dx-projects" aria-label="Connected project evidence">
      {result.projects.map(project => <Link to={project.route} key={project.id}><Network size={15} aria-hidden="true" /> {project.name} <ArrowUpRight size={13} aria-hidden="true" /></Link>)}
    </div>}
    <div className="dx-answer-tools">
      <Sources sources={result.sources} />
      <button type="button" onClick={copy}><Copy size={14} aria-hidden="true" /> Copy answer</button>
    </div>
    {copied && <span className="dx-note" role="status">{copied}</span>}
  </article>;
}

export default function DarkX({ mode }) {
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState([]);
  const [pending, setPending] = useState(false);
  const [allowAi, setAllowAi] = useState(false);
  const controller = useRef(null);
  const input = useRef(null);
  const latest = messages.findLast(message => message.result)?.result;
  const latestTopics = messages.findLast(message => message.result?.topics.length)?.result.topics ?? [];
  const suggestions = latest?.suggestions.length ? latest.suggestions : startingQuestions;

  useEffect(() => () => controller.current?.abort(), []);

  async function submit(value, retry = false) {
    const text = value.trim();
    if (controller.current || !text || text.length > questionLimit) return;
    const request = new AbortController();
    controller.current = request;
    const row = { question: text, id: crypto.randomUUID() };
    setMessages(current => [...(retry ? current.slice(0, -1) : current).slice(-19), row]);
    setQuestion('');
    setPending(true);
    try {
      const result = await askDarkX(text, latestTopics, request.signal, allowAi);
      if (!request.signal.aborted) setMessages(current => current.map(item => item.id === row.id ? { ...item, result } : item));
    } catch {
      if (!request.signal.aborted) setMessages(current => current.map(item => item.id === row.id ? { ...item, issue: 'The portfolio evidence could not be loaded. Try again.' } : item));
    } finally {
      if (controller.current === request) {
        controller.current = null;
        setPending(false);
      }
    }
  }

  function stop() {
    controller.current?.abort();
    controller.current = null;
    setPending(false);
    setMessages(current => current.map(item => item.result || item.issue ? item : { ...item, issue: 'Request stopped.' }));
    input.current?.focus();
  }

  function clear() {
    stop();
    setMessages([]);
    setQuestion('');
  }

  return (
    <main className={`dx-page${mode === 'experience' ? ' dx-page--experience' : ''}`}>
      <header className="dx-header">
        <div className="dx-core" aria-hidden="true"><BrainCircuit size={34} strokeWidth={1.5} /></div>
        <div><span className="dx-kicker">Portfolio knowledge assistant</span><h1>DarkX</h1>
          <p>Explore engineering work, technical skills and the evidence behind them.</p></div>
      </header>

      <section className="dx-console" aria-label="DarkX conversation">
        <header className="dx-toolbar">
          <p className="dx-mode"><span aria-hidden="true" />{latest ? modeNames[latest.mode] : 'Ready to search'}</p>
          <button type="button" onClick={clear} disabled={!messages.length}><Trash2 size={15} aria-hidden="true" /> Clear conversation</button>
        </header>
        {!messages.length && <div className="dx-welcome">
          <h2>Ask about the portfolio</h2>
          <p>Answers draw on the published project showcases and skills network.</p>
        </div>}
        <div className="dx-transcript" role="log" aria-label="Messages" aria-live="polite">
          {messages.map((message, i) => <div className="dx-turn" key={message.id}>
            <p className="dx-question"><span className="dx-sr">Your question: </span>{message.question}</p>
            {message.result ? <Answer result={message.result} question={message.question} />
              : message.issue ? <div className="dx-issue"><p>{message.issue}</p>
                {i === messages.length - 1 && <button type="button" disabled={pending} onClick={() => submit(message.question, true)}><RotateCcw size={14} aria-hidden="true" /> Retry</button>}
              </div> : <p className="dx-pending" role="status">Retrieving portfolio evidence…</p>}
          </div>)}
        </div>
        {!pending && <div className="dx-suggestions" aria-label="Suggested questions">
          {suggestions.map(suggestion => <button type="button" key={suggestion} onClick={() => { submit(suggestion); input.current?.focus(); }}>
            <span>{suggestion}</span><ArrowRight size={15} aria-hidden="true" />
          </button>)}
        </div>}
        <form className="dx-form" onSubmit={event => { event.preventDefault(); submit(question); }}>
          <label htmlFor="darkx-question">Your question</label>
          <div className="dx-composer">
            <textarea id="darkx-question" ref={input} value={question} rows={2} maxLength={questionLimit}
              placeholder="Ask about a project, skill or piece of evidence"
              onChange={event => setQuestion(event.target.value)}
              onKeyDown={event => {
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  submit(question);
                }
              }} />
            {pending ? <button type="button" onClick={stop}><Square size={16} aria-hidden="true" /> Stop</button>
              : <button type="submit" disabled={!question.trim()}><Send size={16} aria-hidden="true" /> Send</button>}
          </div>
          <details className="dx-options"><summary>Privacy and AI options</summary>
            <p>GroqCloud can reorder selected public portfolio facts based on an inferred topic. Your question text and chat history stay out of the provider request. Graph Mode is available without consent. Groq may retain inference logs for up to 30 days for reliability and abuse monitoring, subject to its data controls and legal requirements. <a href="https://console.groq.com/docs/your-data" target="_blank" rel="noreferrer">Groq data handling</a></p>
            <label><input type="checkbox" checked={allowAi} onChange={event => setAllowAi(event.target.checked)} /> Allow GroqCloud to rank public evidence for this visit</label>
          </details>
        </form>
      </section>
      <a className="dx-jump" href="#darkx-question" onClick={event => { event.preventDefault(); input.current?.focus(); }}><ArrowDown size={14} aria-hidden="true" /> Go to question input</a>
    </main>
  );
}
