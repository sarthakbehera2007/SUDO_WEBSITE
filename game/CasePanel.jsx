import React, { useEffect, useRef, useState } from 'react';
import { clues, decodeNote, encodedNote, flag, submitLocation } from './chapter1.js';

export function LaptopCase({ progress, onProgress }) {
  const [input, setInput] = useState('');
  const [decoded, setDecoded] = useState(null);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState('');
  return <section className="laptop-case" aria-label="Account Zero case file">
    <div className="laptop-evidence">
      <h2>Case file</h2>
      <strong>{progress.found.length}/3 clues</strong>
      <ul>{Object.entries(clues).map(([id, clue]) => <li key={id}>
        <b>{clue.name}</b>
        {progress.found.includes(id) ? <code>{clue.content}</code> : <small>Awaiting evidence</small>}
      </li>)}</ul>
    </div>
    <div className="laptop-analysis">
      {progress.completed ? <section className="case-reward" aria-label="Chapter completed">
        <h2>Chapter 1 complete</h2><code>{flag}</code>
        <h3>About SUDO</h3>
        <p>SUDO is SUIIT’s Cyber Security Society. Students learn ethical security together through workshops, practice cases and shared projects.</p>
        <p>The attendance kiosk is marked on your campus map.</p>
      </section> : <>
        <form onSubmit={event => {
          event.preventDefault();
          setDecoded(decodeNote(input) ?? 'Enter valid Base64 text.');
        }}>
          <label htmlFor="decode-input">Base64 decoder</label>
          <div className="laptop-form-row">
            <input id="decode-input" maxLength={256} value={input} onChange={event => setInput(event.target.value)}
              placeholder="Encoded text" spellCheck={false} autoComplete="off" />
            <button type="submit">Decode</button>
          </div>
          {progress.found.includes('note') && <button type="button" onClick={() => { setInput(encodedNote); setDecoded(null); }}>Load Mira’s note</button>}
          {decoded !== null && <output aria-live="polite">{decoded}</output>}
        </form>
        <form onSubmit={event => {
          event.preventDefault();
          const result = submitLocation(progress, answer);
          setFeedback(result.message);
          onProgress(result.progress);
        }}>
          <label htmlFor="location-answer">Where does the note point?</label>
          <div className="laptop-form-row">
            <input id="location-answer" maxLength={80} value={answer} onChange={event => setAnswer(event.target.value)} autoComplete="off" />
            <button type="submit" className="desktop-primary">Submit location</button>
          </div>
          {feedback && <output aria-live="polite">{feedback}</output>}
        </form>
      </>}
    </div>
  </section>;
}

export function CampusPhone({ tab, setTab, messages, progress, onClose, onHint }) {
  return <aside className="campus-phone" aria-label="In-game phone">
    <div className="phone-status"><span>16:40</span><span>Campus</span><button type="button" onClick={onClose} aria-label="Put phone away">×</button></div>
    <nav aria-label="Phone apps">
      <button type="button" aria-pressed={tab === 'messages'} onClick={() => setTab('messages')}>Messages</button>
      <button type="button" aria-pressed={tab === 'inventory'} onClick={() => setTab('inventory')}>Evidence</button>
    </nav>
    <div className="phone-content">
      {tab === 'messages' ? <>
        <h2>Messages</h2>
        {messages.map(({ id, from, body }) => <article key={id}><h3>{from}</h3><p>{body}</p></article>)}
        <article><h3>Guest invitation</h3><p>SUDO Open House</p></article>
      </> : <>
        <h2>Evidence Bag</h2>
        <p>{progress.found.length}/3 clues logged on the Admin laptop.</p>
        <ul>{progress.mapTaken && <li>Campus map</li>}
          {progress.found.map(id => <li key={id}>{clues[id].name}</li>)}</ul>
      </>}
    </div>
    <button type="button" className="phone-hint" onClick={onHint}>Ask Mira for a hint</button>
  </aside>;
}

export function Instructions({ onClose, cinematic, onQuality, canRender }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog ref={ref} className="case-panel" aria-labelledby="campus-instruction-title"
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <div className="case-title"><h2 id="campus-instruction-title">Campus controls</h2><button type="button" onClick={onClose} autoFocus>Close</button></div>
    <p>Use WASD or the arrow keys to walk. Click or drag the scene to look. On a touch screen, hold the arrow buttons and drag to look.</p>
    <p>Aim at an object and press E to use it. After you sit, type and click directly on the screen. Press Esc to stand up again.</p>
    <p>Use P for the phone, H for a hint on the phone, B for the evidence list, and M for the campus map.</p>
    {canRender && <div className="case-row" aria-label="Graphics quality">
      <button type="button" aria-pressed={!cinematic} onClick={() => onQuality(false)}>Balanced</button>
      <button type="button" aria-pressed={cinematic} onClick={() => onQuality(true)}>Cinematic</button>
    </div>}
  </dialog>;
}
