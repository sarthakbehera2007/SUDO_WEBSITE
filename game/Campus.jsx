import React, { Component, memo, useCallback, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PerspectiveCamera } from '@react-three/drei';
import { Building } from './Building.jsx';
import { attemptMove, bounds, contains, eyeHeight, layout, startingPosition } from './navigation.js';
import './campus.css';

const directions = {
  KeyW: 'forward', ArrowUp: 'forward', KeyS: 'back', ArrowDown: 'back',
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right'
};
const World = memo(Building);
const pitchLimit = Math.PI * 0.45;
const floorOf = y => Math.min(2, Math.max(0, Math.round(y / layout.storey)));

function useInputs(state, onMap, onJump) {
  useEffect(() => {
    const player = state.current;
    const keydown = event => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.code === 'KeyM' && !event.repeat) {
        onMap();
        return;
      }
      if (['Digit1', 'Digit2', 'Digit3'].includes(event.code) && !event.repeat) {
        onJump(Number(event.code.at(-1)) - 1);
        return;
      }
      const direction = directions[event.code];
      if (direction && !player.paused && !['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target?.tagName)) {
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
  }, [state, onMap, onJump]);
}

function WalkCamera({ state, updateHud }) {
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
    if (!player.paused) {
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
    camera.position.set(x, y + eyeHeight, z);
    camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
    if (clock.elapsedTime - lastUpdate.current > 0.15) {
      lastUpdate.current = clock.elapsedTime;
      updateHud(player.position);
    }
  });
  return null;
}

function CampusMap({ selected, position }) {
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
  render() {
    if (this.state.failed) return <p className="campus-fallback">The 3D renderer is unavailable on this device. You can still open the floor map.</p>;
    return this.props.children;
  }
}

function Campus() {
  const [position, setPosition] = useState(() => startingPosition(0, true));
  const [mapOpen, setMapOpen] = useState(false);
  const [selected, setSelected] = useState(0);
  const state = useRef({ position, yaw: 0, pitch: 0, keys: new Set(), touch: new Set(), paused: false });
  const toggleMap = useCallback(() => {
    const player = state.current;
    player.paused = !player.paused;
    player.keys.clear();
    player.touch.clear();
    if (player.paused) {
      setSelected(floorOf(player.position.y));
      if (document.pointerLockElement) document.exitPointerLock();
    }
    setMapOpen(player.paused);
  }, []);
  const jump = useCallback(floor => {
    const player = state.current;
    player.position = startingPosition(floor);
    player.yaw = 0;
    player.pitch = 0;
    player.keys.clear();
    player.touch.clear();
    setPosition(player.position);
    setSelected(floor);
  }, []);
  useInputs(state, toggleMap, jump);
  const floor = floorOf(position.y);
  const room = layout.floors[floor].rooms.find(({ rect }) => contains(rect, position.x, position.z));
  const isOutside = !contains(bounds, position.x, position.z);
  return <div className="campus">
    <div className="campus-canvas">
      <RenderBoundary>
        <Canvas dpr={[1, 1.5]} gl={{ antialias: true }} fallback={<p className="campus-fallback">WebGL is unavailable. Open the floor map to view the layout.</p>}>
          <PerspectiveCamera makeDefault fov={67} near={0.06} far={120} />
          <color attach="background" args={['#98acba']} />
          <fog attach="fog" args={['#a2b5bf', 54, 102]} />
          <hemisphereLight args={['#f3f2df', '#8b9493', 2.25]} />
          <directionalLight position={[-12, 22, 18]} color="#ffe7ca" intensity={1.25} />
          <World />
          <WalkCamera state={state} updateHud={setPosition} />
        </Canvas>
      </RenderBoundary>
    </div>
    <div className="campus-location">
      <p>SUDO CAMPUS FILES</p>
      <h1>{room?.name ?? (isOutside ? 'Academic Block' : layout.floors[floor].name)}</h1>
      <small>{room ? layout.floors[floor].name : isOutside ? 'SUIIT / Entrance Plaza' : 'SUIIT / Academic Block'}</small>
    </div>
    <button className="campus-map-button" type="button" onClick={toggleMap} aria-expanded={mapOpen}>Map <kbd>M</kbd></button>
    {!mapOpen && <><div className="campus-crosshair" aria-hidden="true" /><TouchPad state={state} /></>}
    <div className="campus-controls">
      <span className="desktop-controls">WASD / arrows to walk · Click to look · Esc to release mouse</span>
      <span className="mobile-controls">Hold to walk · Drag the scene to look</span>
      <div aria-label="Jump to floor">{layout.floors.map((f, i) =>
        <button key={f.name} type="button" title={f.name} aria-label={'Jump to ' + f.name} aria-pressed={floor === i} onClick={() => jump(i)}>{i + 1}</button>)}</div>
    </div>
    {mapOpen && <section className="campus-map" aria-label="Campus floor map">
      <div className="map-heading"><h2>Campus map</h2><button type="button" onClick={toggleMap}>Close</button></div>
      <div className="map-tabs">{layout.floors.map((f, i) =>
        <button type="button" key={f.name} aria-pressed={selected === i} onClick={() => setSelected(i)}>{f.name}</button>)}</div>
      <CampusMap selected={selected} position={position} />
    </section>}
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
