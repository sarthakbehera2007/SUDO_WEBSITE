import React, { useEffect, useRef, useState } from 'react';
import { clues, decodeNote, encodedNote, flag, hintFor, submitLocation } from './chapter1.js';
import { cameraPlacements } from './propLayout.js';

const headline = {
  reception: 'Security Reception', noticeboard: 'Open house noticeboard', computer: 'Admin workstation',
  note: 'Mira’s note', mira: 'Mira · Student volunteer', phone: 'Guest phone',
  bag: 'Evidence Bag', hint: 'Mira’s hint', kiosk: 'Attendance kiosk',
  servers: 'Server Room', cctv: 'CCTV console', quality: 'Graphics',
};

function EvidenceBag({ progress, onProgress }) {
  const [input, setInput] = useState('');
  const [decoded, setDecoded] = useState(null);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState('');
  const noteAvailable = progress.found.includes('note');
  function verify(event) {
    event.preventDefault();
    const result = submitLocation(progress, answer);
    setFeedback(result.message);
    onProgress(result.progress);
  }
  return <>
    {progress.found.length ? <ul className="case-evidence">
      {progress.found.map(id => <li key={id}><strong>{clues[id].name}</strong><code>{clues[id].content}</code></li>)}
    </ul> : <p>None collected yet. Evidence you inspect will appear here.</p>}
    <form onSubmit={event => {
      event.preventDefault();
      setDecoded(decodeNote(input) ?? 'This is not valid Base64 text.');
    }}>
      <label htmlFor="decode-input">Base64 decoder</label>
      {noteAvailable && <button type="button" onClick={() => { setInput(encodedNote); setDecoded(null); }}>Load Mira’s note</button>}
      <input id="decode-input" maxLength={256} value={input} onChange={event => setInput(event.target.value)} placeholder="Enter the encoded text" spellCheck={false} autoComplete="off" />
      <button type="submit">Decode</button>
      {decoded !== null && <output className="case-result" aria-live="polite">{decoded}</output>}
    </form>
    {!progress.completed && <form onSubmit={verify}>
      <label htmlFor="location-answer">Where does the note point?</label>
      <input id="location-answer" maxLength={80} value={answer} onChange={event => setAnswer(event.target.value)} autoComplete="off" />
      <button type="submit">Submit location</button>
      {feedback && <output aria-live="polite">{feedback}</output>}
    </form>}
    {progress.completed && <section className="case-reward" aria-label="Chapter completed">
      <strong>Chapter 1 complete</strong>
      <code>{flag}</code>
      <h3>About SUDO</h3>
      <p>SUDO is SUIIT’s Cyber Security Society. It brings students together to learn ethical security, practice with fictional cases, and share what they discover.</p>
      <p>The attendance kiosk is marked on your campus map. Chapter 2 begins there.</p>
    </section>}
  </>;
}

function CameraDirectory() {
  const [selected, setSelected] = useState(0);
  const cameras = ['Entrance plaza', 'Admin corridor', 'Central garden', 'Exit gate', 'Upper hall'];
  return <>
    <p>Fictional camera directory. Archive review opens in a later chapter.</p>
    <div className="case-row">
      {cameras.map((camera, i) => <button key={camera} aria-pressed={i === selected} onClick={() => setSelected(i)} type="button">{camera}</button>)}
    </div>
    <div className="camera-status"><code>{cameraPlacements[selected].name}</code><strong>Channel online</strong></div>
  </>;
}

export function CasePanel({ panel, progress, onProgress, onClose, onMap, cinematic, onQuality }) {
  const dialog = useRef(null);
  useEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);
  const object = clues[panel];
  let content;
  if (object && (panel !== 'computer' || progress.computerOn)) content = <>
    <p>{object.detail}</p><code className="case-reading">{object.content}</code>
  </>;
  switch (panel) {
    case 'reception':
      content = <>
        <p>“Welcome to SUIIT. Take a map before you head in. Someone circled Lab 02 in blue. If you’re here for the open house, check the Admin Office first.”</p>
        <button type="button" onClick={() => { onProgress({ ...progress, mapTaken: true }); onMap(); }}>
          {progress.mapTaken ? 'Open campus map' : 'Take campus map'}
        </button>
      </>;
      break;
    case 'computer':
      content = <>{progress.computerOn ? content : <p>The monitor is dark. Switch on the workstation to inspect the saved page.</p>}
        <button type="button" onClick={() => {
          const next = { ...progress, computerOn: !progress.computerOn };
          if (next.computerOn && next.mapTaken && !next.found.includes('computer')) next.found = [...next.found, 'computer'];
          onProgress(next);
        }}>{progress.computerOn ? 'Switch computer off' : 'Switch computer on'}</button>
      </>;
      break;
    case 'mira':
      content = <p>“The administrator clicked a link and this screen appeared. I saved the message and copied the string on the page. Check the noticeboard and the desk. We can work out what each clue tells us.”</p>;
      break;
    case 'phone':
      content = <div className="case-reading"><h3>Guest invitation</h3><p>SUDO Open House</p><p>No incoming calls.</p></div>;
      break;
    case 'bag':
      content = <EvidenceBag progress={progress} onProgress={onProgress} />;
      break;
    case 'hint':
      content = <p>{hintFor(progress)}</p>;
      break;
    case 'kiosk':
      content = <p>{progress.completed ? 'You found the location in Mira’s note. The next chapter starts here.' : 'Attendance kiosk. Investigate the open house notice first.'}</p>;
      break;
    case 'servers':
      content = <><p>Fictional campus equipment. Rack access is read-only.</p><dl className="rack-status">
        {['Notices mirror', 'Campus archive', 'Training VLAN', 'Standby'].map((text, i) => <div key={text}><dt>Rack 0{i + 1}</dt><dd>{text}</dd></div>)}
      </dl></>;
      break;
    case 'cctv':
      content = <CameraDirectory />;
      break;
    case 'quality':
      content = <>
        <p>Balanced keeps the procedural materials and HDR sky. Cinematic adds soft shadows, a local floor reflection, floating dust, and light shafts. It also adds a light camera trail unless reduced motion is enabled.</p>
        <div className="case-row">
          <button type="button" aria-pressed={!cinematic} onClick={() => onQuality(false)}>Balanced</button>
          <button type="button" aria-pressed={cinematic} onClick={() => onQuality(true)}>Cinematic</button>
        </div>
      </>;
      break;
  }
  return <dialog ref={dialog} className="case-panel" aria-labelledby="case-panel-title" onCancel={event => { event.preventDefault(); onClose(); }}>
    <div className="case-title"><h2 id="case-panel-title">{headline[panel]}</h2><button type="button" onClick={onClose} autoFocus>Close</button></div>
    {content}
  </dialog>;
}
