import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useSurfaceMaps } from './Materials.jsx';
import { bounds, doorFor, exteriorOpenings, floorTiles, floorWalls, layout, roofHeight } from './navigation.js';

const { storey, slab, doorHeight } = layout;
const palettes = {
  outside: '#c7b89b', inside: '#bdb8a2', glass: '#416d70',
  stair: '#a9a392', parapet: '#a9ac99', desk: '#5c4738',
};

function rectangular(boxes, rect, bottom, top, color) {
  const [a, b, c, d] = rect;
  boxes.push({ p: [(a + c) / 2, (bottom + top) / 2, (b + d) / 2], s: [c - a, top - bottom, d - b], color });
}

function box(boxes, x, y, z, w, h, d, color) {
  boxes.push({ p: [x, y, z], s: [w, h, d], color });
}

function Beams({ boxes }) {
  const ref = useRef(null);
  const maps = useSurfaceMaps('plaster');
  useLayoutEffect(() => {
    const matrix = new THREE.Matrix4();
    const scale = new THREE.Vector3();
    const location = new THREE.Vector3();
    const rotation = new THREE.Quaternion();
    const tint = new THREE.Color();
    boxes.forEach(({ p, s, color }, i) => {
      matrix.compose(location.fromArray(p), rotation, scale.fromArray(s));
      ref.current.setMatrixAt(i, matrix);
      ref.current.setColorAt(i, tint.set(color));
    });
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.instanceColor.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [boxes]);
  return <instancedMesh ref={ref} args={[null, null, boxes.length]} castShadow receiveShadow>
    <boxGeometry />
    <meshStandardMaterial {...maps} roughness={0.92} normalScale={[0.28, 0.28]} />
  </instancedMesh>;
}

// Signs are drawn locally as text. No font or image requests are needed.
function Sign({ text, position, angle = 0, width = 2.1, height = 0.33, background = '#182b37' }) {
  const texture = useMemo(() => {
    const surface = document.createElement('canvas');
    surface.width = 768;
    surface.height = 128;
    const context = surface.getContext('2d');
    context.fillStyle = background;
    context.fillRect(0, 0, surface.width, surface.height);
    context.strokeStyle = '#a5ac9d';
    context.lineWidth = 4;
    context.strokeRect(6, 6, 756, 116);
    context.font = 'bold 54px system-ui';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillStyle = '#f5eed8';
    context.fillText(text, 384, 63, 690);
    const image = new THREE.CanvasTexture(surface);
    image.colorSpace = THREE.SRGBColorSpace;
    return image;
  }, [text, background]);
  useEffect(() => () => texture.dispose(), [texture]);
  return <mesh position={position} rotation-y={angle}>
    <planeGeometry args={[width, height]} />
    <meshBasicMaterial map={texture} side={THREE.FrontSide} />
  </mesh>;
}

function doorway(boxes, room, y) {
  const { axis, fixed, center, width } = doorFor(room);
  const at = (along, height, w, h) => {
    const [x, z] = axis === 0 ? [along, fixed] : [fixed, along];
    box(boxes, x, height, z, axis === 0 ? w : 0.24, h, axis === 0 ? 0.24 : w, '#544337');
  };
  for (const side of [-1, 1]) at(center + side * width / 2, y + doorHeight / 2, 0.09, doorHeight);
  at(center, y + doorHeight, width + 0.11, 0.1);
}

function roomSign(room, index) {
  const { axis, fixed, center, side } = doorFor(room);
  const offset = ['north', 'west'].includes(side) ? -0.133 : 0.133;
  const [x, z] = axis === 0 ? [center, fixed + offset] : [fixed + offset, center];
  const angle = { north: Math.PI, south: 0, west: -Math.PI / 2, east: Math.PI / 2 }[side];
  return <Sign key={room.name} text={room.name} position={[x, index * storey + 2.62, z]} angle={angle} />;
}

function roomBlocks(boxes, room, y) {
  if (['Admin Office', 'CCTV Room', 'Server Room'].includes(room.name)) return;
  const [x1, z1, x2, z2] = room.rect;
  const width = x2 - x1;
  const depth = z2 - z1;
  const middle = (x1 + x2) / 2;
  const add = (x, height, z, w, h, d, color) => box(boxes, x, y + height, z, w, h, d, color);
  const metal = '#3a4648', wood = '#916b4f', chairColor = '#516b73';
  const chair = (x, z, facing = 1, color = chairColor) => {
    add(x, 0.45, z, 0.43, 0.065, 0.41, color);
    add(x, 0.66, z + facing * 0.185, 0.42, 0.36, 0.055, color);
    for (const side of [-1, 1]) for (const end of [-1, 1]) {
      add(x + side * 0.165, 0.21, z + end * 0.15, 0.037, 0.42, 0.038, metal);
    }
  };
  const desk = (x, z, wide, equipment = 'books') => {
    add(x, 0.752, z, wide, 0.075, 0.66, wood);
    for (const side of [-1, 1]) {
      add(x + side * (wide / 2 - 0.09), 0.36, z, 0.05, 0.72, 0.5, metal);
    }
    if (equipment === 'computer') {
      add(x, 1.054, z - 0.15, 0.53, 0.325, 0.047, '#1e282d');
      add(x, 1.054, z - 0.124, 0.486, 0.276, 0.008, '#3d5e69');
      add(x - 0.036, 1.121, z - 0.118, 0.36, 0.019, 0.009, '#8faeb0');
      add(x, 0.885, z - 0.158, 0.056, 0.18, 0.07, metal);
      add(x, 0.799, z - 0.145, 0.24, 0.02, 0.145, metal);
      add(x, 0.801, z + 0.11, 0.38, 0.024, 0.115, '#3a484e');
      add(x + 0.30, 0.806, z + 0.12, 0.072, 0.034, 0.107, '#3f4a52');
      add(x - 0.39, 0.27, z - 0.13, 0.16, 0.49, 0.35, '#30393c');
      add(x - 0.39, 0.44, z + 0.05, 0.021, 0.02, 0.011, '#87bd85');
    } else if (equipment === 'instrument') {
      add(x - 0.12, 0.9, z - 0.12, 0.36, 0.24, 0.27, '#5c6a65');
      add(x - 0.12, 0.92, z + 0.022, 0.30, 0.105, 0.009, '#366158');
      add(x + 0.28, 0.802, z + 0.034, 0.23, 0.023, 0.15, '#9c9a78');
    } else {
      add(x - 0.21, 0.799, z + 0.015, 0.226, 0.027, 0.165, '#e1d7b6');
      add(x - 0.072, 0.796, z + 0.01, 0.012, 0.012, 0.13, '#435974');
      add(x + 0.24, 0.804, z - 0.11, 0.19, 0.037, 0.16, '#9f725d');
    }
  };
  if (room.kind === 'utility') {
    for (const z of [z1 + 0.9, z2 - 0.9]) {
      add(x2 - 0.48, 0.81, z, 0.55, 0.14, 0.46, '#e0e2d5');
      add(x2 - 0.63, 0.89, z, 0.10, 0.029, 0.16, '#adbfbd');
      add(x2 - 0.23, 0.95, z, 0.114, 0.197, 0.047, '#7a9093');
    }
    return;
  }
  if (room.kind === 'library') {
    for (const x of [x1 + 0.48, x2 - 0.48]) {
      for (const dz of [-1.24, 1.24]) add(x, 0.94, z1 + 2.55 + dz, 0.45, 1.88, 0.08, wood);
      for (let row = 0; row < 4; row++) {
        const shelf = 0.26 + row * 0.41;
        add(x, shelf, z1 + 2.55, 0.48, 0.045, 2.54, wood);
        for (let i = 0; i < 16; i++) {
          const tall = 0.18 + ((row + i) % 4) * 0.034;
          add(x, shelf + 0.023 + tall / 2, z1 + 1.48 + i * 0.132, 0.235, tall, 0.085,
            ['#a66153', '#687962', '#c8a878', '#516577', '#9d8c7b'][(row + i) % 5]);
        }
      }
    }
    desk(middle, z1 + depth * 0.63, Math.min(2, width - 2));
    chair(middle - 0.51, z1 + depth * 0.63 + 0.57);
    chair(middle + 0.51, z1 + depth * 0.63 + 0.57);
    desk(x1 + 1.45, z1 + 0.82, 1.34, 'computer');
    chair(x1 + 1.45, z1 + 1.34);
    return;
  }
  if (room.kind === 'office') {
    desk(middle, z1 + 1.6, Math.min(2, width - 2), 'computer');
    chair(middle, z1 + 2.22);
    add(x1 + 0.47, 0.96, z1 + 0.82, 0.6, 1.92, 1.25, '#778679');
    add(x1 + 0.79, 0.98, z1 + 1.02, 0.033, 0.18, 0.066, metal);
    add(x2 - 0.8, 0.98, z1 + 0.52, 0.47, 0.22, 0.34, '#555d5a');
    add(x2 - 0.8, 0.4, z1 + 0.52, 0.58, 0.8, 0.51, wood);
    return;
  }
  if (room.name === 'Seminar Hall') {
    add(middle, 0.145, z2 - 1.05, width - 1.8, 0.29, 1.7, wood);
    add(middle - 3, 0.80, z2 - 1.13, 0.48, 1.03, 0.38, wood);
    add(middle - 3, 1.33, z2 - 1.13, 0.55, 0.09, 0.45, metal);
    add(middle, 2.13, z2 - 0.15, 4.3, 1.35, 0.07, '#dadfd4');
    add(middle, 2.47, z2 - 0.194, 3.8, 0.115, 0.015, '#526a69');
    for (const side of [-1, 1]) {
      add(middle + side * 2.62, 1.95, z2 - 0.32, 0.32, 0.48, 0.28, metal);
      for (let row = 0; row < 5; row++) for (let seat = 0; seat < 11; seat++) {
        chair(middle + side * (0.94 + seat * 0.734), z1 + 1.36 + row * 0.65, -1, '#4b585b');
      }
    }
    return;
  }
  const lab = room.kind === 'lab';
  const count = Math.floor((width - 0.95) / (lab ? 1.46 : 1.64));
  const rows = Math.min(4, Math.floor((depth - 2.25) / 1.18));
  for (let row = 0; row < rows; row++) for (let column = 0; column < count; column++) {
    const x = x1 + 0.47 + (width - 0.94) * (column + 0.5) / count;
    if (count > 4 && column === Math.floor(count / 2)) continue;
    const z = z1 + 1.74 + row * 1.17;
    const equipment = lab ? (/Electr|Physics/.test(room.name) ? 'instrument' : 'computer') : 'books';
    desk(x, z, lab ? 1.12 : 1.30, equipment);
    chair(x, z + 0.55);
  }
  if (!lab) desk(x1 + 1.08, z1 + 0.66, 1.32);
  add(middle, 1.74, z1 + 0.16, Math.min(3.75, width - 1.1), 0.93, 0.056, lab ? '#e0e2d4' : '#556d60');
  add(middle, 1.95, z1 + 0.2, Math.min(2.25, width - 1.3), 0.022, 0.008, lab ? '#597770' : '#c7ccaf');
  add(middle, 2.91, z1 + depth * 0.51, 0.31, 0.115, 0.24, '#d5d8cb');
  add(middle - 1.0, 2.92, z1 + depth * 0.52, 0.92, 0.033, 0.11, '#ddd9c9');
  add(middle - 1.0, 2.92, z1 + depth * 0.52, 0.11, 0.034, 0.92, '#ddd9c9');
}

function stairTreads(boxes, stair, floor) {
  const [x1, z1, x2, z2] = stair.rect;
  const run = (z2 - z1) / stair.steps;
  const rise = storey / stair.steps;
  const base = floor * storey;
  for (let step = 0; step < stair.steps; step++) {
    const near = z2 - step * run;
    rectangular(boxes, [x1, near - run, x2, near], base + step * rise - 0.16, base + (step + 1) * rise, step % 2 ? '#778183' : '#859092');
  }
}

function floorMeshes(index) {
  const boxes = [];
  const y = index * storey;
  for (const rect of floorTiles(index)) rectangular(boxes, rect, y - slab, y, '#9a9f99');
  for (const segment of floorWalls(index)) {
    const color = index === 0 && segment.kind === 'outside' && segment.y1 <= 1.1 ? '#a36653' : palettes[segment.kind];
    rectangular(boxes, segment.rect, segment.y0, segment.y1, color);
  }
  for (const room of layout.floors[index].rooms) {
    doorway(boxes, room, y);
  }
  for (const side of ['north', 'south', 'east', 'west']) {
    const horizontal = ['north', 'south'].includes(side);
    const fixed = { north: bounds[1], south: bounds[3], east: bounds[2], west: bounds[0] }[side];
    for (const window of exteriorOpenings(side, index).filter(w => w.sill > 0)) {
      const [x, z] = horizontal ? [window.center, fixed] : [fixed, window.center];
      box(boxes, x, y + (window.sill + window.head) / 2, z, horizontal ? 0.09 : 0.22, window.head - window.sill, horizontal ? 0.22 : 0.09, '#35494a');
      box(boxes, x, y + 1.9, z, horizontal ? window.width : 0.22, 0.08, horizontal ? 0.22 : window.width, '#35494a');
    }
  }
  if (index < layout.floors.length - 1) for (const stair of layout.stairs) stairTreads(boxes, stair, index);
  return boxes;
}

function Floor({ index, active }) {
  const boxes = useMemo(() => floorMeshes(index), [index]);
  const furniture = useMemo(() => {
    const pieces = [];
    for (const room of layout.floors[index].rooms) roomBlocks(pieces, room, index * storey);
    return pieces;
  }, [index]);
  return <group name={layout.floors[index].name}>
    <Beams boxes={boxes} />
    {active && <Beams boxes={furniture} />}
    {layout.floors[index].rooms.map(room => roomSign(room, index))}
    {layout.stairs.map(stair => {
      const x = (stair.rect[0] + stair.rect[2]) / 2;
      const y = index * storey + 2.62;
      return <React.Fragment key={stair.name}>
        {index < 2 && <Sign text={stair.name + ' / UP'} position={[x, y, stair.rect[3] + 0.15]} />}
        {index > 0 && <Sign text={stair.name + ' / DOWN'} position={[x, y, stair.rect[1] - 0.15]} angle={Math.PI} />}
      </React.Fragment>;
    })}
  </group>;
}

export function GroundFloor({ active }) { return <Floor index={0} active={active} />; }
export function FirstFloor({ active }) { return <Floor index={1} active={active} />; }
export function SecondFloor({ active }) { return <Floor index={2} active={active} />; }

function siteMeshes() {
  const boxes = [];
  rectangular(boxes, layout.plot, -0.5, -0.02, '#5b6750');
  rectangular(boxes, [-17, bounds[3], 17, 27], -0.12, 0, '#ae8270');
  rectangular(boxes, [-37, 27, 37, 29], -0.14, 0, '#434b52');
  for (const rect of floorTiles(layout.floors.length, true)) rectangular(boxes, rect, roofHeight - slab, roofHeight, '#9a9584');
  for (const x of [-10, 10]) {
    box(boxes, x, 5.9, bounds[3] + 0.37, 1.18, 11.8, 0.8, '#d0bf9e');
  }
  for (const x of [-12, 12]) {
    box(boxes, x, 3.4, bounds[3] + 0.68, 3.05, 0.6, 1.35, '#a26352');
    for (const dx of [-1.39, 1.39]) box(boxes, x + dx, 1.65, bounds[3] + 0.68, 0.28, 3.3, 1.35, '#a26352');
  }
  for (const x of [-28, -24, -20, -16, 16, 20, 24, 28]) {
    box(boxes, x, 0.23, 20, 0.75, 0.46, 0.75, '#7e5040');
    box(boxes, x, 0.7, 20, 0.58, 0.64, 0.58, '#74834d');
  }
  for (const { rect } of layout.gardens) {
    rectangular(boxes, rect, -slab, 0.01, '#748652');
    const [a, b, c, d] = rect;
    for (const [x, z] of [[a + 1.4, b + 1.5], [c - 1.4, b + 2], [a + 2.3, d - 1.8], [c - 2.3, d - 2.4]]) {
      box(boxes, x, 0.43, z, 1.45, 0.82, 1.5, '#5d743d');
      box(boxes, x + 0.17, 0.85, z, 0.96, 0.58, 0.8, '#78934e');
    }
  }
  for (const z of [6.75, -8.1]) for (let x = -25; x < 30; x += 5) {
    for (let f = 0; f < 3; f++) box(boxes, x, f * storey + 3.21, z, 2, 0.06, 0.3, '#e6dec5');
  }
  return boxes;
}

export function Building({ floor }) {
  return <>
    <Beams boxes={useMemo(siteMeshes, [])} />
    <GroundFloor active={floor === 0} />
    <FirstFloor active={floor === 1} />
    <SecondFloor active={floor === 2} />
    <Sign text="SUIIT / ACADEMIC BLOCK" position={[0, 7.45, bounds[3] + 0.46]} width={13.1} height={0.98} />
    {layout.gates.map(gate => <Sign key={gate.name} text={gate.name} position={[gate.x, 3.02, bounds[3] + 0.12]} />)}
    {layout.lobby.desks.map(desk => <Sign key={desk.name} text={desk.name} position={[(desk.rect[0] + desk.rect[2]) / 2, 1.4, desk.rect[3] + 0.14]} />)}
  </>;
}
