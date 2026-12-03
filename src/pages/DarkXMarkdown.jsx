import { Fragment, useState } from 'react';

function Inline({ text }) {
  return text.split(/(\x60[^\x60\n]+\x60|\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g).map((part, index) => {
    if (part.startsWith('\x60') && part.endsWith('\x60') && part.length > 2) return <code key={index}>{part.slice(1, -1)}</code>;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) return <em key={index}>{part.slice(1, -1)}</em>;
    return <Fragment key={index}>{part}</Fragment>;
  });
}

function CodeBlock({ value }) {
  const [status, setStatus] = useState('');
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setStatus('Code copied');
    } catch {
      setStatus('Copy unavailable');
    }
  }
  return <div className="dx-code">
    <div><button type="button" onClick={copy}>Copy code</button><span role="status">{status}</span></div>
    <pre tabIndex={0}><code>{value}</code></pre>
  </div>;
}

// Render a small Markdown subset as React text. Portfolio links use verified source IDs.
export function ChatMarkdown({ markdown }) {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n');
  const blocks = [];
  for (let i = 0; i < lines.length;) {
    const line = lines[i];
    const key = i++;
    if (!line.trim()) continue;
    if (/^\s*(?:\x60{3,}|~{3,})/.test(line)) {
      const code = [];
      while (i < lines.length && !/^\s*(?:\x60{3,}|~{3,})\s*$/.test(lines[i])) code.push(lines[i++]);
      if (i < lines.length) i++;
      blocks.push(<CodeBlock key={key} value={code.join('\n')} />);
      continue;
    }
    const heading = /^#{1,6}\s+(.+)/.exec(line);
    if (heading) {
      blocks.push(<h3 key={key}><Inline text={heading[1]} /></h3>);
      continue;
    }
    const list = /^(\s*[-*+]|\s*\d+[.)])\s+(.+)$/.exec(line);
    if (list) {
      const numbered = /\d/.test(list[1]);
      const pattern = numbered ? /^\s*\d+[.)]\s+(.+)$/ : /^\s*[-*+]\s+(.+)$/;
      const items = [list[2]];
      let next;
      while ((next = pattern.exec(lines[i] ?? ''))) {
        items.push(next[1]);
        i++;
      }
      const Tag = numbered ? 'ol' : 'ul';
      blocks.push(<Tag key={key}>{items.map((text, idx) => <li key={idx}><Inline text={text} /></li>)}</Tag>);
      continue;
    }
    const paragraph = [line];
    while (i < lines.length && lines[i].trim() && !/^\s*(?:\x60{3,}|~{3,}|#+\s|[-*+]\s|\d+[.)]\s)/.test(lines[i])) paragraph.push(lines[i++]);
    blocks.push(<p key={key}><Inline text={paragraph.join(' ')} /></p>);
  }
  return <div className="dx-markdown">{blocks}</div>;
}
