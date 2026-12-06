import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, BrainCircuit, Copy, Network, RotateCcw, Send, Square, Trash2 } from 'lucide-react';
import { askDarkX, loadDarkXAvailability, questionLimit, startingQuestions } from '../lib/darkx';
import { ChatMarkdown } from './DarkXMarkdown';
import './DarkX.css';

const modeNames = { graph: 'Graph Mode', static: 'Static Mode', ai: 'AI Agent Mode', local: 'Local reply' };
const agentNotes = {
  limited: 'The AI quota is reached. This reply uses the portfolio fallback.',
  busy: 'The AI agent is busy. This reply uses the portfolio fallback.',
  unavailable: 'The AI agent could not complete this turn.',
  truncated: 'The AI reached its response limit before finishing. The incomplete answer was discarded.'
};
const contributionLabels = {
  'Implemented by the developer': 'Individual work',
  'Team work': 'Team work',
  'Applied in the project': 'Techniques applied'
};
const contributionLine = /^(Implemented by the developer|Team work|Applied in the project) — ([^:]+):\s*(.+)$/u;

function EvidenceAnswer({ result }) {
  const direct = result.direct ?? [];
  const explanation = result.explanation;
  const paragraphs = result.answer.split('\n\n').filter(paragraph => !direct.includes(paragraph) && paragraph !== explanation);
  const scope = paragraphs.filter(paragraph => paragraph.startsWith('Scope: '));
  const contributions = paragraphs.map(paragraph => contributionLine.exec(paragraph)).filter(Boolean);
  const prose = paragraphs.filter(paragraph => !scope.includes(paragraph) && !contributionLine.test(paragraph));
  const lead = direct.length ? null : prose[0];
  const details = prose.filter(paragraph => paragraph !== lead);
  const groups = Object.entries(contributionLabels).flatMap(([label, heading]) => {
    const rows = contributions.filter(row => row[1] === label);
    return rows.length ? [{ heading, rows }] : [];
  });
  const boundaries = scope.map(paragraph => <p key={paragraph}><strong>Scope</strong> {paragraph.slice(7)}</p>);

  return <>
    {direct.map(text => <p className="dx-direct" key={text}>{text}</p>)}
    {explanation && <p>{explanation}</p>}
    {lead && <p>{lead}</p>}
    {groups.map(({ heading, rows }) => <p className="dx-contribution-summary" key={heading}>
      <strong>{heading}</strong> {rows.slice(0, 2).map(row => row[2]).join(', ')}
    </p>)}
    {boundaries}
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

function Answer({ result }) {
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
    {result.ai_status === 'limited' && <p className="dx-note" role="status">AI planning is at its limit. This answer uses live graph evidence.</p>}
    {result.ai_status === 'unavailable' && <p className="dx-note" role="status">AI planning is unavailable. This answer uses live graph evidence.</p>}
    {result.ai_status === 'mock' && <p className="dx-note" role="status">Local test response used a synthetic provider.</p>}
    {agentNotes[result.agent_status] && !(result.agent_status === 'truncated' && result.answer_kind === 'fallback')
      && <p className="dx-note" role="status">{agentNotes[result.agent_status]}</p>}
    {result.format === 'markdown' && result.answer_kind === 'general' && <p className="dx-note">General AI explanation</p>}
    {result.format === 'markdown' ? <ChatMarkdown markdown={result.answer} /> : result.mode === 'local' ? <>
      <p>{result.answer}</p>
      {result.kind === 'concept' && <p className="dx-note">General concept with a portfolio example. Project sources provide the implementation evidence.</p>}
    </> : <EvidenceAnswer result={result} />}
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
  const [availability, setAvailability] = useState('');
  const transcript = useRef(null);
  const composer = useRef(null);
  const controller = useRef(null);
  const input = useRef(null);
  const latest = messages.findLast(message => message.result)?.result;
  const latestTopics = messages.findLast(message => message.result?.topics.length)?.result.topics ?? [];
  const suggestions = messages.length ? (latest?.suggestions ?? []).slice(0, 2) : startingQuestions.slice(0, 3);
  const showSuggestions = !pending && suggestions.length > 0;

  useEffect(() => {
    const check = new AbortController();
    loadDarkXAvailability(check.signal).then(setAvailability).catch(() => {});
    return () => {
      check.abort();
      controller.current?.abort();
    };
  }, []);
  useEffect(() => {
    const log = transcript.current;
    const turn = log?.lastElementChild;
    if (!turn) return;
    log.scrollTop = turn.offsetTop - parseFloat(getComputedStyle(log).paddingTop);
    composer.current?.scrollIntoView({ block: 'nearest' });
  }, [messages]);

  const availabilityText = {
    available: allowAi ? 'AI conversation enabled' : 'Enable chat sharing to use the AI agent',
    portfolio: 'Graph Mode · Portfolio questions only',
    unavailable: 'AI agent temporarily unavailable',
    static: 'Static Mode · Full AI conversation unavailable'
  }[availability];

  async function submit(value, retry = false) {
    const text = value.trim();
    if (controller.current || !text || text.length > questionLimit) return;
    const request = new AbortController();
    controller.current = request;
    const history = messages.filter(item => item.shared && item.result?.format === 'markdown'
      && item.result.answer_kind !== 'fallback').slice(-2).flatMap(item => [
        { role: 'user', content: item.question }, { role: 'assistant', content: item.result.answer.slice(0, questionLimit) }
      ]);
    const row = { question: text, id: crypto.randomUUID(), shared: allowAi };
    setMessages(current => [...(retry ? current.slice(0, -1) : current).slice(-19), row]);
    setQuestion('');
    setPending(true);
    try {
      const result = await askDarkX(text, latestTopics, request.signal, allowAi, history);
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

  const suggestedQuestions = (
    <div className="dx-suggestions">
      {suggestions.map(suggestion => <button type="button" key={suggestion} onClick={() => {
        input.current?.focus({ preventScroll: true });
        submit(suggestion);
      }}>
        <span>{suggestion}</span><ArrowRight size={14} aria-hidden="true" />
      </button>)}
    </div>
  );

  return (
    <main className={`dx-page${mode === 'experience' ? ' dx-page--experience' : ''}`}>
      <header className="dx-header">
        <div className="dx-core" aria-hidden="true"><BrainCircuit size={34} strokeWidth={1.5} /></div>
        <div><span className="dx-kicker">Portfolio knowledge assistant</span><h1>DarkX</h1>
          <p>Explore engineering work, technical skills and the evidence behind them.</p></div>
      </header>

      <section className="dx-console" aria-label="DarkX conversation">
        <header className="dx-toolbar">
          <p className="dx-mode"><span aria-hidden="true" />{latest ? modeNames[latest.mode] : 'New conversation'}</p>
          <button type="button" onClick={clear} disabled={!messages.length}><Trash2 size={15} aria-hidden="true" /> Clear conversation</button>
        </header>
        {!messages.length && <div className="dx-welcome">
          <h2>Ask about the portfolio</h2>
          <p>{availabilityText || 'Checking assistant availability…'}</p>
          {showSuggestions && suggestedQuestions}
        </div>}
        <div className="dx-transcript" ref={transcript} role="log" aria-label="Messages" aria-live="polite"
          tabIndex={messages.length ? 0 : undefined}>
          {messages.map((message, i) => <div className="dx-turn" key={message.id}>
            <p className="dx-question"><span className="dx-sr">Your question: </span>{message.question}</p>
            {message.result ? <Answer result={message.result} />
              : message.issue ? <div className="dx-issue"><p>{message.issue}</p>
                {i === messages.length - 1 && <button type="button" disabled={pending} onClick={() => submit(message.question, true)}><RotateCcw size={14} aria-hidden="true" /> Retry</button>}
              </div> : <p className="dx-pending" role="status">{message.shared ? 'Preparing an AI response…' : 'Retrieving portfolio evidence…'}</p>}
          </div>)}
        </div>
        <form className="dx-form" onSubmit={event => { event.preventDefault(); submit(question); }}>
          <label htmlFor="darkx-question">Your question</label>
          <div className="dx-composer" ref={composer}>
            <textarea id="darkx-question" ref={input} value={question} rows={2} maxLength={questionLimit}
              placeholder={allowAi ? 'Ask about programming, engineering or the portfolio' : 'Ask about a portfolio project or skill'}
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
          {!!messages.length && showSuggestions && <details className="dx-options" key={latest === messages.at(-1)?.result ? messages.at(-1)?.id : undefined}>
            <summary>Follow-up ideas</summary>
            {suggestedQuestions}
          </details>}
          <details className="dx-options"><summary>Privacy and AI options</summary>
            <p>When enabled, DarkX sends your question and up to two earlier eligible exchanges from this visit to GroqCloud, along with public portfolio evidence when needed. Leave out credentials, personal information, and private source code. Graph Mode is available without sharing chat with GroqCloud. <a href="https://console.groq.com/docs/your-data" target="_blank" rel="noreferrer">Groq data handling</a></p>
            <label><input type="checkbox" checked={allowAi} onChange={event => {
              setAllowAi(event.target.checked);
              if (!event.target.checked) {
                if (controller.current) stop();
                setMessages(current => current.map(item => ({ ...item, shared: false })));
              }
            }} /> Allow GroqCloud to receive my questions and recent chat during this visit</label>
          </details>
        </form>
      </section>
    </main>
  );
}
