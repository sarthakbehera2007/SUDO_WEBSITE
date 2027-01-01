import React, { Component, memo, useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, PerspectiveCamera } from '@react-three/drei';
import { Building } from './Building.jsx';
import { AdminDesktop } from './AdminDesktop.jsx';
import { laptopStation, mainStation } from './adminData.js';
import { HeldItem, InteractionMarker, Props } from './Props.jsx';
import { Atmosphere } from './Materials.jsx';
import { CampusPhone, Instructions } from './CasePanel.jsx';
import { clues, focusObject, hintFor, objective, recordClue, restoreProgress, storageKey } from './chapter1.js';
import { adminPosition, caseStops, hotspots, kioskPosition, lab02, mapPosition, portableItems } from './propLayout.js';
import { attemptMove, bounds, contains, eyeHeight, layout, startingPosition } from './navigation.js';
import './campus.css';

const directions = {
  KeyW: 'forward', ArrowUp: 'forward', KeyS: 'back', ArrowDown: 'back',
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right'
};
const World = memo(Building);
const pitchLimit = Math.PI * 0.45;
const floorOf = y => Math.min(2, Math.max(0, Math.round(y / layout.storey)));

function useInputs(state, onMap, onJump, onAction) {
  useEffect(() => {
    const player = state.current;
    const keydown = event => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.target?.closest?.('dialog, [data-game-device]') ||
          ['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target?.tagName)) return;
      if (event.code === 'KeyM' && !event.repeat) {
        onMap();
        return;
      }
      if (['KeyE', 'KeyP', 'KeyB', 'KeyH'].includes(event.code) && !event.repeat) {
        onAction(event.code);
        return;
      }
      if (['Digit1', 'Digit2', 'Digit3'].includes(event.code) && !event.repeat) {
        onJump(Number(event.code.at(-1)) - 1);
        return;
      }
      const direction = directions[event.code];
      if (direction && !player.paused) {
        event.preventDefault();
        player.keys.add(event.code);
      }
    };
    const keyup = event => player.keys.delete(event.code);
    const resetKeys = () => { player.keys.clear(); player.touch.clear(); };
    window.addEventListener('keydown', keydown);
    window.addEventListener('keyup', keyup);
    window.addEventListener('blur', resetKeys);
    return () => {
      window.removeEventListener('keydown', keydown);
      window.removeEventListener('keyup', keyup);
      window.removeEventListener('blur', resetKeys);
      resetKeys();
    };
  }, [state, onMap, onJump, onAction]);
}

function WalkCamera({ state, updateHud, seat, reducedMotion }) {
  const canvas = useThree(three => three.gl.domElement);
  const camera = useThree(three => three.camera);
  const lastUpdate = useRef(-1);

  useEffect(() => {
    const player = state.current;
    const look = (dx, dy) => {
      player.yaw -= dx * 0.0029;
      player.pitch = Math.max(-pitchLimit, Math.min(pitchLimit, player.pitch - dy * 0.0029));
    };
    let turn = null;
    const press = event => {
      if (event.button !== 0 || player.paused) return;
      canvas.focus({ preventScroll: true });
      turn = { id: event.pointerId, x: event.clientX, y: event.clientY };
      canvas.setPointerCapture?.(event.pointerId);
      if (event.pointerType === 'mouse' && document.pointerLockElement !== canvas) {
        try { canvas.requestPointerLock?.()?.catch(() => {}); } catch { /* Drag input is still available. */ }
      }
    };
    const move = event => {
      if (player.paused) return;
      if (document.pointerLockElement === canvas) look(event.movementX, event.movementY);
      else if (turn?.id === event.pointerId) {
        look(event.clientX - turn.x, event.clientY - turn.y);
        turn.x = event.clientX;
        turn.y = event.clientY;
      }
    };
    const release = event => { if (turn?.id === event.pointerId) turn = null; };
    const unlock = () => {
      if (document.pointerLockElement !== canvas) player.keys.clear();
    };
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label', '3D campus. Click to look or drag on touch screens.');
    canvas.addEventListener('pointerdown', press);
    document.addEventListener('pointermove', move);
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
    document.addEventListener('pointerlockchange', unlock);
    return () => {
      if (document.pointerLockElement === canvas) document.exitPointerLock();
      canvas.removeEventListener('pointerdown', press);
      document.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', release);
      canvas.removeEventListener('pointercancel', release);
      document.removeEventListener('pointerlockchange', unlock);
    };
  }, [canvas, state]);

  useFrame(({ clock }, delta) => {
    const player = state.current;
    if (!player.paused && !seat) {
      const pressed = new Set([...Array.from(player.keys, key => directions[key]), ...player.touch]);
      const forward = Number(pressed.has('forward')) - Number(pressed.has('back'));
      const side = Number(pressed.has('right')) - Number(pressed.has('left'));
      if (forward || side) {
        const speed = Math.min(delta, 0.08) * 4.2 / Math.hypot(forward, side);
        const sin = Math.sin(player.yaw), cos = Math.cos(player.yaw);
        player.position = attemptMove(player.position, (side * cos - forward * sin) * speed, (-side * sin - forward * cos) * speed);
      }
    }
    const { x, y, z } = player.position;
    if (seat) {
      const t = reducedMotion ? 1 : 1 - Math.exp(-10.5 * Math.min(delta, 0.09));
      const laptop = seat.id === laptopStation.id;
      const goalY = seat.screen[1] + (laptop ? 0.095 : 0.055);
      const halfHeight = Math.tan(camera.fov * Math.PI / 360);
      const screenWidth = laptop ? 0.346 : 0.57;
      const distance = Math.max(laptop ? 0.34 : 0.50, screenWidth / (2 * halfHeight * camera.aspect * 0.92));
      const goalZ = seat.screen[2] + distance;
      camera.position.set(camera.position.x + (seat.x - camera.position.x) * t,
        camera.position.y + (goalY - camera.position.y) * t, camera.position.z + (goalZ - camera.position.z) * t);
      const yaw = Math.atan2(Math.sin(camera.rotation.y), Math.cos(camera.rotation.y));
      const targetPitch = Math.atan2(seat.screen[1] - goalY, distance);
      camera.rotation.set(camera.rotation.x + (targetPitch - camera.rotation.x) * t, yaw * (1 - t), 0, 'YXZ');
    } else {
      camera.position.set(x, y + eyeHeight, z);
      camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
    }
    if (clock.elapsedTime - lastUpdate.current > 0.15) {
      lastUpdate.current = clock.elapsedTime;
      updateHud(player.position, player.yaw, player.pitch);
    }
  });
  return null;
}

function CampusMap({ selected, position, progress }) {
  const rooms = layout.floors[selected].rooms;
  const rect = ([x1, z1, x2, z2]) => ({ x: x1, y: z1, width: x2 - x1, height: z2 - z1 });
  return <svg viewBox="-34 -19 68 38" role="img" aria-label={layout.floors[selected].name + ' rooms'}>
    <rect {...rect(bounds)} className="map-outline" />
    {rooms.map(room => <g key={room.name}>
      <rect {...rect(room.rect)} className={'map-room ' + room.kind} rx=".19" />
      <text x={(room.rect[0] + room.rect[2]) / 2} y={(room.rect[1] + room.rect[3]) / 2} textAnchor="middle" dominantBaseline="middle"
        textLength={Math.min(room.name.length * 0.49, room.rect[2] - room.rect[0] - 0.4)} lengthAdjust="spacingAndGlyphs">{room.name}</text>
    </g>)}
    {layout.gardens.map(garden => <g key={garden.name}>
      <rect {...rect(garden.rect)} className="map-garden" />
      <text x={(garden.rect[0] + garden.rect[2]) / 2} y={(garden.rect[1] + garden.rect[3]) / 2} textAnchor="middle">{garden.name}</text>
    </g>)}
    {layout.stairs.map(stair => <g key={stair.name}>
      <rect {...rect(stair.rect)} className="map-stair" />
      <text x={(stair.rect[0] + stair.rect[2]) / 2} y={(stair.rect[1] + stair.rect[3]) / 2} textAnchor="middle" transform={`rotate(-90 ${(stair.rect[0] + stair.rect[2]) / 2} ${(stair.rect[1] + stair.rect[3]) / 2})`}>{stair.name}</text>
    </g>)}
    {selected === 0 && <>
      <circle cx={(progress.completed ? kioskPosition : progress.mapTaken ? adminPosition : mapPosition)[0]}
        cy={(progress.completed ? kioskPosition : progress.mapTaken ? adminPosition : mapPosition)[1]} r="1.3" className="map-objective" />
      <text x={mapPosition[0]} y={mapPosition[1] - 1.5} textAnchor="middle">Security</text>
      <text x={kioskPosition[0]} y={kioskPosition[1] - 1.35} textAnchor="middle">Kiosk</text>
    </>}
    {selected === 1 && progress.mapTaken &&
      <ellipse cx={(lab02[0] + lab02[2]) / 2} cy={(lab02[1] + lab02[3]) / 2}
        rx={(lab02[2] - lab02[0]) * 0.46} ry="1.95" className="map-lab-ring" />}
    {selected === 0 && layout.gates.map(gate => <text key={gate.name} x={gate.x} y="16" textAnchor="middle">{gate.name}</text>)}
    {selected === floorOf(position.y) && <circle cx={Math.min(bounds[2], Math.max(bounds[0], position.x))} cy={Math.min(bounds[3], Math.max(bounds[1], position.z))} r=".66" className="map-player" />}
  </svg>;
}

function TouchPad({ state }) {
  return <div className="touch-pad" aria-label="Touch movement">
    {Object.entries({ forward: '↑', left: '←', back: '↓', right: '→' }).map(([direction, symbol]) =>
      <button key={direction} type="button" className={'touch-' + direction} aria-label={'Walk ' + direction}
        onPointerDown={event => {
          event.currentTarget.setPointerCapture(event.pointerId);
          state.current.touch.add(direction);
        }}
        onLostPointerCapture={() => state.current.touch.delete(direction)}
        onPointerUp={() => state.current.touch.delete(direction)}
        onPointerCancel={() => state.current.touch.delete(direction)}>{symbol}</button>)}
  </div>;
}

class RenderBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFailed(); }
  render() {
    if (this.state.failed) return <p className="campus-fallback">The 3D renderer is unavailable on this device. You can still open the floor map.</p>;
    return this.props.children;
  }
}

function webglAvailable() {
  try {
    const context = document.createElement('canvas').getContext('webgl2');
    context?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(context);
  } catch {
    return false;
  }
}
function DeviceScreen({ seat, hidden, children }) {
  const laptop = seat.id === laptopStation.id;
  const [x, y, z] = seat.screen;
  return <Html transform position={[x, y, z + 0.012]} distanceFactor={400 * (laptop ? 0.346 : 0.57) / 640}
    zIndexRange={[2, 1]} pointerEvents="auto">
    <div className="device-face" hidden={hidden} style={{ height: laptop ? 366 : 372 }}>{children}</div>
  </Html>;
}

function MapWalkthrough({ stop, position, progress, onVisit, onInspect }) {
  return <section className="case-map-walk" aria-label="Map walkthrough">
    <h2>Map walkthrough</h2>
    <p>WebGL is unavailable on this device. Select a location to continue the same investigation.</p>
    <div className="case-row">
      {caseStops.map(room => <button type="button" key={room.name}
        aria-pressed={room === stop} onClick={() => onVisit(room)}>{room.name}</button>)}
    </div>
    <CampusMap selected={stop?.floor ?? 0} position={position} progress={progress} />
    {stop && <div className="case-row" aria-label={'Inspect ' + stop.name}>
      {hotspots.filter(item => stop.objects.includes(item.id) &&
        (!Object.hasOwn(clues, item.id) || progress.mapTaken) &&
        (item.id !== 'note' || !progress.found.includes('note')))
        .map(item => <button type="button" key={item.id} onClick={() => onInspect(item.id)}>{item.id === 'reception' && progress.mapTaken ? 'Read campus map' : item.label}</button>)}
    </div>}
  </section>;
}
function loadProgress() {
  try { return restoreProgress(localStorage.getItem(storageKey)); }
  catch { return restoreProgress(null); }
}

function Campus() {
  const [position, setPosition] = useState(() => startingPosition(0, true));
  const [mapOpen, setMapOpen] = useState(false);
  const [selected, setSelected] = useState(0);
  const [instructionsOpen, setInstructionsOpen] = useState(false);
  const [phoneTab, setPhoneTab] = useState(null);
  const [messages, setMessages] = useState([]);
  const [carried, setCarried] = useState(null);
  const [focusedChannel, setFocusedChannel] = useState(0);
  const [rack, setRack] = useState(0);
  const [kioskAwake, setKioskAwake] = useState(false);
  const [deskLamp, setDeskLamp] = useState(true);
  const [seat, setSeat] = useState(null);
  const [showDesktop, setShowDesktop] = useState(false);
  const [laptopOn, setLaptopOn] = useState(true);
  const [draft, setDraft] = useState('');
  const deviceInput = useRef({ kind: '', at: 0 });
  const seatTimer = useRef(null);
  useEffect(() => () => clearTimeout(seatTimer.current), []);
  const [target, setTarget] = useState(null);
  const [progress, setProgress] = useState(loadProgress);
  const [cinematic, setCinematic] = useState(false);
  const [canRender, setCanRender] = useState(webglAvailable);
  const [stop, setStop] = useState(null);
  const reportUnavailable = useCallback(() => setCanRender(false), []);
  const visitStop = useCallback(room => {
    const [x, z] = room.position;
    const next = { x, y: room.floor * layout.storey, z };
    state.current.position = next;
    setPosition(next);
    setStop(room);
  }, []);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const state = useRef({ position, yaw: 0, pitch: 0, keys: new Set(), touch: new Set(), paused: false });

  const changeProgress = useCallback(next => {
    setProgress(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* Memory-only play remains available. */ }
  }, []);
  const pause = useCallback(paused => {
    const player = state.current;
    player.paused = paused;
    player.keys.clear();
    player.touch.clear();
    if (paused && document.pointerLockElement) document.exitPointerLock();
  }, []);
  const toggleMap = useCallback(() => {
    if (instructionsOpen || seat) return;
    setPhoneTab(null);
    setSelected(floorOf(state.current.position.y));
    setMapOpen(!mapOpen);
    pause(!mapOpen);
  }, [mapOpen, instructionsOpen, pause, seat]);
  const sendMessage = useCallback(({ id, from, body }) => {
    setMessages(current => [{ id, from, body }, ...current.filter(item => item.id !== id)]);
  }, []);
  const takeOrUse = useCallback(id => {
    if (!id || mapOpen || instructionsOpen || seat || phoneTab) return;
    if (id === mainStation.id || id === laptopStation.id) {
      pause(true);
      setCarried(null);
      setSeat(id === mainStation.id ? mainStation : laptopStation);
      if (!canRender || reducedMotion) setShowDesktop(true);
      else seatTimer.current = setTimeout(() => setShowDesktop(true), 480);
      return;
    }
    if (id === 'reception') {
      if (progress.mapTaken) { toggleMap(); return; }
      changeProgress({ ...progress, mapTaken: true });
      setCarried(id);
      return;
    }
    if (id === 'note' || id === 'noticeboard') {
      changeProgress(recordClue(progress, id));
      if (id === 'note' && progress.mapTaken) setCarried(id);
      return;
    }
    if (id === 'mira') {
      sendMessage({ id, from: 'Mira', body: 'I saved the administrator’s email and left a note by the monitor. Check the red notice inside the office, then use the laptop to put the clues together.' });
    } else if (id === 'kiosk') {
      setKioskAwake(active => !active);
    } else if (id === 'cctv') {
      setFocusedChannel(channel => (channel + 1) % 3);
    } else if (id === 'servers') {
      setRack(index => (index + 1) % 4);
    } else if (id === 'desk-lamp') {
      setDeskLamp(on => !on);
    } else if (portableItems[id]) {
      setCarried(item => item === id ? null : id);
    }
  }, [canRender, changeProgress, instructionsOpen, mapOpen, pause, phoneTab, progress, reducedMotion, seat, sendMessage, toggleMap]);
  const leaveDesk = useCallback(() => {
    clearTimeout(seatTimer.current);
    setShowDesktop(false);
    setSeat(null);
    setPhoneTab(null);
    pause(false);
  }, [pause]);
  const setPhone = useCallback(tab => {
    if (instructionsOpen || mapOpen) return;
    setPhoneTab(tab);
    pause(Boolean(tab || seat));
  }, [instructionsOpen, mapOpen, pause, seat]);
  const openHint = useCallback(() => {
    sendMessage({ id: 'hint', from: 'Mira · Hint', body: hintFor(progress) });
    setPhone('messages');
  }, [progress, sendMessage, setPhone]);
  useEffect(() => {
    const escape = event => {
      if (event.key !== 'Escape' || instructionsOpen) return;
      if (phoneTab) setPhone(null);
      else if (seat) leaveDesk();
      else if (mapOpen) toggleMap();
      else setCarried(null);
    };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [instructionsOpen, leaveDesk, mapOpen, phoneTab, seat, setPhone, toggleMap]);
  const powered = seat?.id === laptopStation.id ? laptopOn : progress.computerOn;
  const togglePower = () => {
    if (seat?.id === laptopStation.id) setLaptopOn(value => !value);
    else changeProgress({ ...progress, computerOn: !progress.computerOn });
  };
  const inspectSavedPage = () => changeProgress(recordClue(progress, 'computer', powered));
  const updateHud = useCallback((next, yaw, pitch) => {
    setPosition(next);
    setTarget(focusObject(next, yaw, pitch, progress));
  }, [progress]);
  const jump = useCallback(floor => {
    if (seat || instructionsOpen || phoneTab) return;
    const player = state.current;
    player.position = startingPosition(floor);
    player.yaw = 0;
    player.pitch = 0;
    player.keys.clear();
    player.touch.clear();
    setPosition(player.position);
    setTarget(null);
    setSelected(floor);
  }, [instructionsOpen, phoneTab, seat]);
  const action = useCallback(key => {
    if (key === 'KeyE') {
      if (carried) { setCarried(null); return; }
      const player = state.current;
      takeOrUse(focusObject(player.position, player.yaw, player.pitch, progress)?.id);
    } else if (key === 'KeyH') openHint();
    else {
      const tab = key === 'KeyB' ? 'inventory' : 'messages';
      setPhone(phoneTab === tab ? null : tab);
    }
  }, [carried, openHint, phoneTab, progress, setPhone, takeOrUse]);
  useInputs(state, toggleMap, jump, action);
  const floor = floorOf(position.y);
  const room = layout.floors[floor].rooms.find(({ rect }) => contains(rect, position.x, position.z));
  const isOutside = !contains(bounds, position.x, position.z);

  const desktop = seat && showDesktop && <AdminDesktop device={seat} on={powered} onPower={togglePower}
    onExit={leaveDesk} onEvidence={inspectSavedPage} found={progress.found.includes('computer')}
    input={deviceInput} draft={draft} setDraft={setDraft} progress={progress} onProgress={changeProgress} />;

  return <div className={'campus' + (cinematic ? ' campus-cinematic' : '') + (canRender ? '' : ' campus-map-only')}>
    {canRender ? <div className="campus-canvas">
      <RenderBoundary onFailed={reportUnavailable} key={cinematic ? 'cinematic' : 'balanced'}>
        <Canvas dpr={cinematic ? [1, 1.45] : [1, 1.2]} gl={{ antialias: true }} shadows={cinematic}
          fallback={<p className="campus-fallback">WebGL is unavailable. Open the floor map to view the layout.</p>}>
          <PerspectiveCamera makeDefault position={[-4.5, 1.62, 24]} fov={67} near={0.06} far={156} />
          <Atmosphere />
          <fog attach="fog" args={['#9ba8a8', 42, 122]} />
          <hemisphereLight args={['#f1eee0', '#838785', 1.5]} />
          <directionalLight position={[-26, 38, 29]} color="#ffe4be" intensity={1.65} castShadow={cinematic}
            shadow-mapSize={[1536, 1536]} shadow-camera-left={-54} shadow-camera-right={54}
            shadow-camera-top={52} shadow-camera-bottom={-52} shadow-camera-far={129}
            shadow-normalBias={0.08} shadow-bias={-0.0002} shadow-radius={3} />
          <World floor={floor} />
          <Props computerOn={progress.computerOn} laptopOn={laptopOn} seat={seat} input={deviceInput} progress={progress} carried={carried} deskLamp={deskLamp} kioskAwake={kioskAwake} rack={rack} channel={focusedChannel} floor={floor} cinematic={cinematic} reducedMotion={reducedMotion} />
          {!seat && !mapOpen && !phoneTab && !instructionsOpen && !carried && <InteractionMarker target={target} />}
          {!seat && !mapOpen && !phoneTab && <HeldItem item={carried} />}
          {desktop && <DeviceScreen seat={seat} hidden={Boolean(phoneTab)}>{desktop}</DeviceScreen>}
          <WalkCamera state={state} updateHud={updateHud} seat={seat} reducedMotion={reducedMotion} />
        </Canvas>
      </RenderBoundary>
    </div> : <MapWalkthrough stop={stop} position={position} progress={progress} onVisit={visitStop} onInspect={takeOrUse} />}
    <div className="campus-location" data-seated={Boolean(seat)}>
      <p>CHAPTER 1 / ACCOUNT ZERO</p>
      <h1>{room?.name ?? (isOutside ? 'Academic Block' : layout.floors[floor].name)}</h1>
      <small>{isOutside ? 'SUIIT / Entrance Plaza' : layout.floors[floor].name}</small>
      <div className="case-task"><strong>{progress.found.length}/3 Clues found</strong><span>{objective(progress)}</span></div>
    </div>
    {!seat && <button className="campus-map-button" type="button" onClick={toggleMap} aria-expanded={mapOpen}>Map <kbd>M</kbd></button>}
    {!mapOpen && !instructionsOpen && !phoneTab && !seat && <>
      {canRender && <><div className="campus-crosshair" aria-hidden="true" /><TouchPad state={state} /></>}
      {canRender && (target || carried) && <button className="case-interact" type="button" onClick={() => action('KeyE')}>
        <kbd>E</kbd> {carried ? (portableItems[carried] ? 'Return ' + portableItems[carried].name : 'Put in Evidence Bag') : target.id === 'reception' && progress.mapTaken ? 'Read campus map' : target.label}
      </button>}
      <div className="case-dock" aria-label="Case tools">
        <button type="button" onClick={() => setPhone('inventory')}>Evidence <kbd>B</kbd></button>
        <button type="button" onClick={() => setPhone('messages')}>Phone{messages.length > 0 && <span className="phone-indicator" aria-label="Messages available" />} <kbd>P</kbd></button>
        <button type="button" onClick={openHint}>Hint</button>
        <button type="button" onClick={() => { setInstructionsOpen(true); pause(true); }}>Controls</button>
      </div>
    </>}
    {canRender && !seat && !mapOpen && !phoneTab && <div className="campus-controls">
      <span className="desktop-controls">WASD / arrows to walk · Click to look · Esc to release mouse</span>
      <span className="mobile-controls">Hold to walk · Drag the scene to look</span>
      <div aria-label="Jump to floor">{layout.floors.map((f, i) =>
        <button key={f.name} type="button" title={f.name} aria-label={'Jump to ' + f.name} aria-pressed={floor === i} onClick={() => jump(i)}>{i + 1}</button>)}</div>
    </div>}
    {seat && !phoneTab && <div className="seat-instructions">
      <button type="button" onClick={openHint}>Hint on phone</button>
      <button type="button" onClick={leaveDesk}>Stand up <kbd>Esc</kbd></button>
    </div>}
    {mapOpen && <section className="campus-map" aria-label="Campus floor map">
      <div className="map-heading"><h2>Campus map</h2><button type="button" onClick={toggleMap}>Close</button></div>
      <div className="map-tabs">{layout.floors.map((f, i) =>
        <button type="button" key={f.name} aria-pressed={selected === i} onClick={() => setSelected(i)}>{f.name}</button>)}</div>
      <CampusMap selected={selected} position={position} progress={progress} />
    </section>}
    {!canRender && desktop && <div className="fallback-device" hidden={Boolean(phoneTab)}>{desktop}</div>}
    {phoneTab && <CampusPhone tab={phoneTab} setTab={setPhoneTab} messages={messages} progress={progress}
      onClose={() => setPhone(null)} onHint={openHint} />}
    {instructionsOpen && <Instructions canRender={canRender} cinematic={cinematic} onQuality={setCinematic}
      onClose={() => { setInstructionsOpen(false); pause(false); }} />}
  </div>;
}

let root;
export function mountCampus(container) {
  if (root) return;
  root = createRoot(container);
  root.render(<Campus />);
}
export function unmountCampus() {
  root?.unmount();
  root = undefined;
}
