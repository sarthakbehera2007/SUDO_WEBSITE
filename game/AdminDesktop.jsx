import React, { useEffect, useRef, useState } from 'react';
import { adminCommand, adminFiles, adminPages, archivedMail, pageForAddress } from './adminData.js';
import { LaptopCase } from './CasePanel.jsx';
import './admin-desktop.css';

const apps = [
  { id: 'inbox', label: 'Inbox', symbol: '✉' },
  { id: 'files', label: 'Files', symbol: '▤' },
  { id: 'browser', label: 'Browser', symbol: '◎' },
  { id: 'console', label: 'Terminal', symbol: '>_' }
];

function Inbox({ inspectPage }) {
  const [selected, setSelected] = useState(null);
  const mail = archivedMail.find(message => message.id === selected);
  return <div className="desktop-split">
    <nav className="desktop-sidebar" aria-label="Saved messages">
      <h3>Saved mail</h3>
      {archivedMail.map(message => <button key={message.id} type="button" aria-pressed={selected === message.id} onClick={() => setSelected(message.id)}>
        <strong>{message.subject}</strong><small>{message.sender} · {message.time}</small><span>{message.preview}</span>
      </button>)}
    </nav>
    <article className="mail-reader">
      {mail ? <>
        <h2>{mail.subject}</h2>
        <dl className="mail-fields"><div><dt>From</dt><dd>{mail.sender} &lt;{mail.address}&gt;</dd></div><div><dt>Received</dt><dd>{mail.time}</dd></div></dl>
        <p>{mail.body}</p>
        {mail.id === 'revalidation' && <button type="button" className="desktop-primary" onClick={inspectPage}>Open saved page</button>}
      </> : <>
        <h2>Admin Inbox</h2>
        <p>Mira left the original email and the official booking here. Open a message to compare its sender and details.</p>
      </>}
    </article>
  </div>;
}

function Files({ draft, setDraft }) {
  const [selected, select] = useState('open-house.txt');
  return <div className="desktop-split">
    <nav className="desktop-sidebar" aria-label="Local files">
      <h3>Case folder</h3>
      {Object.keys(adminFiles).map(name => <button key={name} type="button" aria-pressed={selected === name} onClick={() => select(name)}>{name}</button>)}
    </nav>
    <article className="mail-reader">
      <h2>{selected}</h2>
      {selected === 'case-notes.txt' ?
        <><label htmlFor="desktop-notes">Working notes</label>
          <textarea id="desktop-notes" maxLength={2500} value={draft} spellCheck={false}
            onChange={event => setDraft(event.target.value)} rows={8} placeholder="Compare the sender address with the campus directory." />
          <p className="desktop-muted">Notes are available while this game session is open.</p></> :
        <pre className="desktop-document">{adminFiles[selected]}</pre>}
    </article>
  </div>;
}

function Browser({ page, go, found }) {
  const [address, addressChange] = useState(adminPages[page].url);
  const [error, setError] = useState('');
  useEffect(() => { addressChange(adminPages[page].url); setError(''); }, [page]);
  return <section aria-label="Campus browser" className="desktop-browser">
    <form className="desktop-address" onSubmit={event => {
      event.preventDefault();
      const destination = pageForAddress(address);
      if (destination) { go(destination); addressChange(adminPages[destination].url); setError(''); }
      else setError('That address is outside this offline desktop. Choose a saved campus page.');
    }}>
      <label htmlFor="admin-url">Address</label>
      <input id="admin-url" value={address} maxLength={180} autoComplete="off" spellCheck={false} onChange={event => addressChange(event.target.value)} />
      <button type="submit">Open</button>
    </form>
    {error && <p role="status" className="desktop-address-error">{error}</p>}
    <nav className="desktop-bookmarks" aria-label="Saved campus pages">
      {[['directory', 'Campus directory'], ['booking', 'Open house booking'], ['account', 'Saved account page']].map(([id, label]) =>
        <button key={id} type="button" aria-pressed={id === page} onClick={() => go(id)}>{label}</button>)}
    </nav>
    {page === 'account' ? <article className="desktop-snapshot">
      <p>ARCHIVED RESPONSE · 16:33</p>
      <h2>YOUR ACCOUNT: 0</h2>
      <p>This is the page on the monitor when the administrator asked for help.</p>
      <p className="desktop-evidence" role="status">{found ? 'Clue logged in the laptop case file.' : 'Collect the guest map to add this page to the case.'}</p>
    </article> : <article className="desktop-portal">
      <p>CAMPUS NOTICES</p>
      <h2>{adminPages[page].title}</h2>
      {page === 'directory' ? <dl className="mail-fields"><div><dt>Office</dt><dd>Campus Notices</dd></div><div><dt>Mailbox</dt><dd>notices@suiit.example</dd></div></dl>
        : <dl className="mail-fields"><div><dt>Event</dt><dd>SUDO Open House</dd></div><div><dt>Room</dt><dd>Lab 02</dd></div><div><dt>Start</dt><dd>5:00 p.m.</dd></div><div><dt>Admission</dt><dd>Guests welcome</dd></div></dl>}
    </article>}
  </section>;
}

function Terminal({ draft }) {
  const [command, setCommand] = useState('');
  const [transcript, setTranscript] = useState('guest@admin · Case archive\nType help for available commands.');
  const log = useRef(null);
  useEffect(() => { if (log.current) log.current.scrollTop = log.current.scrollHeight; }, [transcript]);
  return <section className="desktop-cli">
    <pre role="log" ref={log}>{transcript}</pre>
    <form onSubmit={event => {
      event.preventDefault();
      if (!command.trim()) return;
      const result = adminCommand(command, draft);
      setTranscript(current => result.clear ? '' : (current + '\n\n$ ' + result.echo + '\n' + result.text).slice(-9000));
      setCommand('');
    }}>
      <label htmlFor="admin-cli">guest@admin $</label>
      <input id="admin-cli" value={command} onChange={event => setCommand(event.target.value)} maxLength={180}
        aria-label="Simulated terminal command" spellCheck={false} autoComplete="off" placeholder="help" />
      <button type="submit">Run</button>
    </form>
  </section>;
}

export function AdminDesktop({ device, on, onPower, onExit, onEvidence, found, input, draft, setDraft, progress, onProgress }) {
  const workspace = useRef(null);
  useEffect(() => workspace.current?.focus(), []);
  const laptop = device.id === 'admin-laptop';
  const [app, setApp] = useState(laptop ? 'case' : 'inbox');
  const [page, setPage] = useState('directory');
  const go = next => {
    setPage(next);
    if (next === 'account') onEvidence();
  };
  const inspectPage = () => { setApp('browser'); go('account'); };
  return <section ref={workspace} tabIndex={-1} aria-labelledby="admin-device-title" className="admin-desktop" data-game-device
    onKeyDown={event => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); onExit(); return; }
      if (on && (event.key.length === 1 || event.key === 'Enter' || event.key === 'Backspace')) {
        input.current = { kind: 'key', at: performance.now() };
      }
    }}
    onPointerMove={event => {
      if (on && (input.current.kind !== 'key' || performance.now() - input.current.at > 155)) {
        const rect = event.currentTarget.getBoundingClientRect();
        input.current = { kind: 'mouse', at: performance.now(), x: (event.clientX - rect.left) / rect.width - 0.5, y: (event.clientY - rect.top) / rect.height - 0.5 };
      }
    }}>
    <header className="desktop-top">
      <div><strong id="admin-device-title">{device.id === 'computer' ? 'Admin workstation' : 'Admin laptop'}</strong><small>Offline campus workspace</small></div>
      <div className="desktop-actions">
        {on && <button className="desktop-power" type="button" onClick={onPower}>Power off</button>}
      </div>
    </header>
    {on ? <>
      <nav className="desktop-apps" aria-label="Workstation apps">
        {(laptop ? [{ id: 'case', label: 'Case file', symbol: '▣' }, ...apps] : apps).map(item => <button key={item.id} type="button" aria-pressed={app === item.id} onClick={() => setApp(item.id)}>
          <span aria-hidden="true">{item.symbol}</span> {item.label}
        </button>)}
      </nav>
      <div className="desktop-body">
        {app === 'case' && <LaptopCase progress={progress} onProgress={onProgress} />}
        {app === 'inbox' && <Inbox inspectPage={inspectPage} />}
        {app === 'files' && <Files draft={draft} setDraft={setDraft} />}
        {app === 'browser' && <Browser page={page} go={go} found={found} />}
        {app === 'console' && <Terminal draft={draft} />}
      </div>
    </> : <div className="desktop-off"><p>Device asleep</p><button type="button" onClick={onPower}>Power on</button></div>}
  </section>;
}
