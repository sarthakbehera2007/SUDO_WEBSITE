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
  if (room.kind === 'utility' || ['Admin Office', 'CCTV Room', 'Server Room'].includes(room.name)) return;
  const [x1, z1, x2, z2] = room.rect;
  const length = x2 - x1;
  const desk = (x, z, wide, monitor) => {
    box(boxes, x, y + 0.76, z, wide, 0.12, 0.65, '#8d6849');
    for (const side of [-1, 1]) box(boxes, x + side * (wide / 2 - 0.11), y + 0.34, z, 0.1, 0.68, 0.53, '#353e40');
    if (monitor) {
      box(boxes, x, y + 1.04, z, 0.52, 0.32, 0.10, '#253038');
      box(boxes, x, y + 1.04, z + 0.055, 0.45, 0.24, 0.012, '#447075');
    }
  };
  if (room.kind === 'library') {
    for (const x of [x1 + 0.55, x2 - 0.55]) {
      box(boxes, x, y + 0.93, z1 + 2.5, 0.44, 1.86, 2.6, '#795b45');
      for (let row = 0; row < 4; row++) {
        box(boxes, x, y + 0.27 + row * 0.4, z1 + 2.5, 0.48, 0.24, 2.35, row % 2 ? '#ad9464' : '#737a62');
      }
    }
    desk((x1 + x2) / 2, z2 - 2, Math.min(2, length - 2), false);
  } else if (room.kind === 'office') {
    desk(x1 + length * 0.5, z1 + 1.6, Math.min(2, length - 2), true);
  } else {
    const rows = Math.min(3, Math.floor((z2 - z1 - 1.5) / 1.55));
    const columns = Math.min(4, Math.floor(length / 2.1));
    for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
      desk(x1 + length * (column + 0.5) / columns, z1 + 1.15 + row * 1.55, 1.4, room.kind === 'lab');
    }
    box(boxes, (x1 + x2) / 2, y + 1.9, z1 + 0.12, Math.min(3, length - 1), 0.92, 0.05, '#d5d8c9');
  }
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
    roomBlocks(boxes, room, y);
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

function Floor({ index }) {
  const boxes = useMemo(() => floorMeshes(index), [index]);
  return <group name={layout.floors[index].name}>
    <Beams boxes={boxes} />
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

export function GroundFloor() { return <Floor index={0} />; }
export function FirstFloor() { return <Floor index={1} />; }
export function SecondFloor() { return <Floor index={2} />; }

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

export function Building() {
  return <>
    <Beams boxes={useMemo(siteMeshes, [])} />
    <GroundFloor />
    <FirstFloor />
    <SecondFloor />
    <Sign text="SUIIT / ACADEMIC BLOCK" position={[0, 7.45, bounds[3] + 0.46]} width={13.1} height={0.98} />
    {layout.gates.map(gate => <Sign key={gate.name} text={gate.name} position={[gate.x, 3.02, bounds[3] + 0.12]} />)}
    {layout.lobby.desks.map(desk => <Sign key={desk.name} text={desk.name} position={[(desk.rect[0] + desk.rect[2]) / 2, 1.4, desk.rect[3] + 0.14]} />)}
  </>;
}
