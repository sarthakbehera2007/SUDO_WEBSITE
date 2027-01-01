import React, { useEffect, useRef, useState } from 'react';
import { club, complete, directory, execute, fileText, home, promptPath, quick, resolvePath } from './shell.js';
import { Icon } from './Icons.jsx';

export const labels = {
  terminal: 'Terminal', files: 'Files', browser: 'Browser', about: 'About SUDO', events: 'Events',
  projects: 'Projects', team: 'Team', ctf: 'CTF', join: 'Join', normal: 'Normal Mode',
  mission: 'Mission', activities: 'Activities', contact: 'Contact'
};

function Prompt({ cwd, compact = false }) {
  return <span className={'sudo-prompt' + (compact ? ' sudo-prompt-compact' : '')}>
    {!compact && <span>┌──(<b>guest㉿sudo</b>)-[<em>{promptPath(cwd)}</em>]</span>}
    <span>└─$</span>
  </span>;
}

export function TerminalView({ active, theme, onAction }) {
  const [cwd, setCwd] = useState(home);
  const [input, setInput] = useState('');
  const [history, setHistory] = useState([]);
  const [cursor, setCursor] = useState(null);
  const [lines, setLines] = useState([]);
  const [welcome, setWelcome] = useState(true);
  const [suggestions, setSuggestions] = useState([]);
  const savedDraft = useRef('');
  const next = useRef(0);
  const field = useRef(null), scroll = useRef(null);
  useEffect(() => { if (active) field.current?.focus({ preventScroll: true }); }, [active]);
  useEffect(() => { if (scroll.current) scroll.current.scrollTop = scroll.current.scrollHeight; }, [lines, suggestions]);
  const run = value => {
    const command = value.trim();
    setInput(''); setCursor(null); setSuggestions([]);
    if (!command) return;
    const nextHistory = [...history, command].slice(-80);
    setHistory(nextHistory);
    const result = execute(command, { cwd, history: nextHistory, theme });
    if (result.cwd) setCwd(result.cwd);
    if (result.action === 'clear') { setLines([]); setWelcome(false); }
    else setLines(current => [...current, { id: next.current++, cwd, command, output: result.output }].slice(-80));
    if (result.action) onAction(result);
    if (result.action !== 'open' && result.action !== 'close' && result.action !== 'normal') field.current?.focus({ preventScroll: true });
  };
  const keydown = event => {
    if (event.ctrlKey && !event.altKey && event.key.toLowerCase() === 'l') {
      event.preventDefault();
      setLines([]); setSuggestions([]); setWelcome(false);
    } else if (event.key === 'Tab' && !event.shiftKey && input.trim()) {
      const candidates = complete(input, cwd);
      if (!candidates.length) return;
      event.preventDefault();
      if (candidates.length === 1) {
        setInput(candidates[0]); setSuggestions([]);
      } else {
        const prefix = candidates.reduce((a, b) => {
          const mismatch = [...a].findIndex((letter, i) => b[i] !== letter);
          return mismatch < 0 ? a : a.slice(0, mismatch);
        });
        if (prefix.length > input.length) setInput(prefix);
        setSuggestions(candidates);
      }
    } else if (event.key === 'ArrowUp' && history.length) {
      event.preventDefault();
      if (cursor === null) savedDraft.current = input;
      const index = cursor === null ? history.length - 1 : Math.max(0, cursor - 1);
      setCursor(index); setInput(history[index]);
    } else if (event.key === 'ArrowDown' && cursor !== null) {
      event.preventDefault();
      const index = cursor + 1;
      setCursor(index >= history.length ? null : index);
      setInput(index >= history.length ? savedDraft.current : history[index]);
    }
  };
  return <div className={'sudo-terminal scheme-' + theme}>
    <div className="sudo-term-scroll" ref={scroll}>
      {welcome && <div className="sudo-term-intro">
        <strong>SUDO.OS</strong><span>Cyber Security Society · SUIIT</span>
        <p>Guest session. Type <code>help</code> for available commands.</p>
      </div>}
      <div className="sudo-term-log" role="log" aria-label="Terminal history">
        {lines.map(line => <div className="sudo-term-entry" key={line.id}>
          <Prompt cwd={line.cwd} /><span className="sudo-term-typed">{line.command}</span>
          {line.output && <pre>{line.output}</pre>}
        </div>)}
      </div>
      <form className="sudo-command" onSubmit={event => { event.preventDefault(); run(input); }}>
        <div><Prompt cwd={cwd} /><input aria-label="Terminal command" value={input} ref={field} maxLength={180}
          spellCheck={false} autoComplete="off" autoCapitalize="none"
          onKeyDown={keydown} onChange={event => { setInput(event.target.value); setCursor(null); setSuggestions([]); }} /></div>
        <button className="sudo-command-run" type="submit">Run</button>
      </form>
      {suggestions.length > 0 && <div className="sudo-suggestions" role="status">{suggestions.join('  ')}</div>}
    </div>
    <div className="sudo-quick" aria-label="Terminal shortcuts">
      {quick.map(name => <button key={name} type="button" className={name === 'join' ? 'sudo-join' : ''} onClick={() => run(name)}>{name[0].toUpperCase() + name.slice(1)}</button>)}
    </div>
  </div>;
}

export function ClubContent({ id, open }) {
  const item = club[id];
  return <article className="sudo-club-page">
    <div className="sudo-page-eyebrow">SUDO · SUIIT</div>
    <h2>{item.title}</h2><p>{item.intro}</p>
    <div className="sudo-content-list">{item.items.map(([heading, body]) => <section key={heading}><h3>{heading}</h3><p>{body}</p></section>)}</div>
    <div className="sudo-page-actions">
      {id !== 'events' && <button type="button" onClick={() => open('events')}>See Events</button>}
      {id !== 'join' && <button type="button" className="sudo-join" onClick={() => open('join')}>Join SUDO</button>}
      {id === 'join' && <button type="button" onClick={() => open('contact')}>Contact details</button>}
    </div>
  </article>;
}

export function FilesView({ requestedPath, request }) {
  const [cwd, setCwd] = useState(home), [file, setFile] = useState(null);
  const [selected, select] = useState(null);
  const visit = p => {
    if (directory(p)) { setCwd(p); setFile(null); select(null); }
    else if (fileText(p) !== null) { setCwd(p.slice(0, p.lastIndexOf('/')) || '/'); setFile(p); select(p); }
  };
  useEffect(() => { if (requestedPath) visit(requestedPath); }, [requestedPath, request]);
  return <div className="sudo-files">
    <div className="sudo-path">
      <button type="button" onClick={() => visit(resolvePath('..', cwd))} aria-label="Parent folder" disabled={cwd === '/'}>↑</button>
      <code>{cwd}</code>
      <button type="button" className="sudo-primary" disabled={!selected} onClick={() => visit(selected)}>Open</button>
    </div>
    <div className="sudo-file-body">
      <div className="sudo-file-list" aria-label="Directory entries">
        {(directory(cwd) ?? []).map(item => <button key={item.path} type="button" aria-pressed={selected === item.path}
          onClick={() => select(item.path)} onDoubleClick={() => visit(item.path)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); visit(item.path); } }}>
          <Icon name={item.folder ? 'files' : 'file'} />{item.name}
        </button>)}
      </div>
      <pre className="sudo-file-preview">{file ? fileText(file) : 'Select a file or folder, then choose Open.'}</pre>
    </div>
  </div>;
}

const browserPages = Object.keys(club);
export function BrowserView({ open }) {
  const [page, setPage] = useState('about');
  const [address, setAddress] = useState('sudo.local/about');
  const [error, setError] = useState('');
  const visit = id => { setAddress('sudo.local/' + id); setPage(id); setError(''); };
  function go(event) {
    event.preventDefault();
    const route = address.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^sudo\.local\/?/, '').replace(/^\/|\/$/g, '');
    if (browserPages.includes(route)) visit(route);
    else setError('This browser only opens local SUDO pages.');
  }
  return <section className="sudo-browser">
    <form className="sudo-path" onSubmit={go}>
      <Icon name="browser" /><input aria-label="Local address" value={address} maxLength={120} autoComplete="off" spellCheck={false} onChange={e => setAddress(e.target.value)} />
      <button type="submit" className="sudo-primary">Go</button>
    </form>
    <nav className="sudo-bookmarks" aria-label="Local bookmarks">
      {['about', 'events', 'projects', 'team', 'join'].map(id => <button key={id} type="button" aria-pressed={page === id} onClick={() => visit(id)}>{labels[id]}</button>)}
    </nav>
    {error && <p className="sudo-browser-error" role="status">{error}</p>}
    <ClubContent id={page} open={open} />
  </section>;
}
