import layout from './layout.json' with { type: 'json' };
import { propColliders } from './propLayout.js';

export { layout };
const { width, depth, storey, slab, wall, doorWidth, doorHeight, floors, stairs, gardens } = layout;
export const bounds = [-width / 2, -depth / 2, width / 2, depth / 2];
export const roofHeight = floors.length * storey;
export const playerRadius = 0.28;
export const eyeHeight = 1.62;
export const risePerStep = 0.22;
const stance = 0.025;
const height = storey - slab;
const axes = { north: 0, south: 0, east: 1, west: 1 };

export function contains(rect, x, z) {
  return x >= rect[0] && x <= rect[2] && z >= rect[1] && z <= rect[3];
}

export function roomSides(rect) {
  const [x1, z1, x2, z2] = rect;
  return { north: [x1, x2, z1], south: [x1, x2, z2], west: [z1, z2, x1], east: [z1, z2, x2] };
}

export function doorFor(room) {
  const side = room.door;
  const [start, end, fixed] = roomSides(room.rect)[side];
  const center = room.doorAt ?? (start + end) / 2;
  return { side, axis: axes[side], fixed, center, width: room.doorWidth ?? doorWidth };
}

function band(axis, from, to, fixed) {
  return axis === 0 ? [from, fixed - wall / 2, to, fixed + wall / 2] : [fixed - wall / 2, from, fixed + wall / 2, to];
}

function pushWall(target, axis, from, to, fixed, y0, y1, kind) {
  if (to - from > 0.001 && y1 > y0) target.push({ rect: band(axis, from, to, fixed), y0, y1, kind });
}

function wallWithOpenings(target, axis, start, end, fixed, base, openings, kind) {
  let cursor = start;
  for (const opening of openings) {
    const left = opening.center - opening.width / 2;
    const right = opening.center + opening.width / 2;
    pushWall(target, axis, cursor, left, fixed, base, base + height, kind);
    pushWall(target, axis, left, right, fixed, base, base + opening.sill, kind);
    pushWall(target, axis, left, right, fixed, base + opening.head, base + height, kind);
    if (opening.sill > 0) {
      pushWall(target, axis, left, right, fixed, base + opening.sill, base + opening.head, 'glass');
    }
    cursor = right;
  }
  pushWall(target, axis, cursor, end, fixed, base, base + height, kind);
}

export function exteriorOpenings(side, floor) {
  if (side === 'south' && floor === 0) {
    return layout.gates.map(gate => ({ center: gate.x, width: gate.width, sill: 0, head: 2.7, label: gate.name }));
  }
  const length = axes[side] === 0 ? width : depth;
  const count = Math.floor((length - 4) / 4);
  return Array.from({ length: count }, (_, i) => ({
    center: (i + 0.5) * length / count - length / 2,
    width: axes[side] === 0 ? 2.25 : 1.9,
    sill: 0.8,
    head: 2.95
  }));
}

export function floorWalls(floor) {
  const rectangles = [];
  const y = floor * storey;
  for (const [side, [start, end, fixed]] of Object.entries(roomSides(bounds))) {
    wallWithOpenings(rectangles, axes[side], start, end, fixed, y, exteriorOpenings(side, floor), 'outside');
  }
  for (const room of floors[floor].rooms) {
    const door = doorFor(room);
    for (const [side, [start, end, fixed]] of Object.entries(roomSides(room.rect))) {
      const [,, exteriorEdge] = roomSides(bounds)[side];
      if (Math.abs(fixed - exteriorEdge) < wall / 2) continue;
      const openings = side === door.side ? [{ ...door, sill: 0, head: doorHeight }] : [];
      wallWithOpenings(rectangles, axes[side], start, end, fixed, y, openings, 'inside');
    }
  }
  for (const garden of gardens) {
    for (const [side, [start, end, fixed]] of Object.entries(roomSides(garden.rect))) {
      if (floor === 0 && side === 'south') {
        pushWall(rectangles, 0, start, (start + end) / 2 - 1, fixed, y, y + 0.55, 'parapet');
        pushWall(rectangles, 0, (start + end) / 2 + 1, end, fixed, y, y + 0.55, 'parapet');
      } else {
        pushWall(rectangles, axes[side], start, end, fixed, y, y + 1.05, 'parapet');
      }
    }
  }
  for (const stair of stairs) {
    const [x1, z1, x2, z2] = stair.rect;
    pushWall(rectangles, 1, z1, z2, x1, y, y + height, 'stair');
    pushWall(rectangles, 1, z1, z2, x2, y, y + height, 'stair');
    if (floor === floors.length - 1) pushWall(rectangles, 0, x1, x2, z2, y, y + 1.05, 'parapet');
  }
  if (floor === 0) {
    for (const desk of layout.lobby.desks) rectangles.push({ rect: desk.rect, y0: 0, y1: 1.05, kind: 'desk' });
  }
  return rectangles;
}

export const walls = [...floors.flatMap((_, i) => floorWalls(i)), ...propColliders];

export function floorTiles(index, isRoof = false) {
  const holes = [...gardens.map(g => g.rect)];
  if (index > 0 && !isRoof) holes.push(...stairs.map(s => s.rect));
  const xs = [...new Set([bounds[0], bounds[2], ...holes.flatMap(r => [r[0], r[2]])])].sort((a, b) => a - b);
  const zs = [...new Set([bounds[1], bounds[3], ...holes.flatMap(r => [r[1], r[3]])])].sort((a, b) => a - b);
  return xs.slice(0, -1).flatMap((x, i) => zs.slice(0, -1).flatMap((z, j) => {
    const x2 = xs[i + 1], z2 = zs[j + 1];
    return holes.some(hole => contains(hole, (x + x2) / 2, (z + z2) / 2)) ? [] : [[x, z, x2, z2]];
  }));
}

export function floorAt(x, z, y) {
  if (!contains(bounds, x, z)) return Math.abs(y) < risePerStep ? 0 : null;
  const garden = gardens.some(g => contains(g.rect, x, z));
  const stair = stairs.find(s => x > s.rect[0] && x < s.rect[2] && z > s.rect[1] && z < s.rect[3]);
  const sources = garden ? [0] : stair ? floors.slice(1).map((_, i) =>
    storey * (i + (stair.rect[3] - z) / (stair.rect[3] - stair.rect[1]))) : floors.map((_, i) => i * storey);
  const nearest = sources.reduce((a, b) => Math.abs(y - b) < Math.abs(y - a) ? b : a);
  return Math.abs(y - nearest) <= risePerStep ? nearest : null;
}

function intersects(wallBox, x, z, y) {
  if (wallBox.y0 >= y + eyeHeight + 0.05 || wallBox.y1 <= y + stance) return false;
  const [x1, z1, x2, z2] = wallBox.rect;
  const dx = x - Math.max(x1, Math.min(x2, x));
  const dz = z - Math.max(z1, Math.min(z2, z));
  return dx * dx + dz * dz < playerRadius * playerRadius;
}

export function attemptMove(position, dx, dz) {
  let { x, y, z } = position;
  const count = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.09));
  for (let i = 0; i < count; i += 1) {
    for (const axis of ['x', 'z']) {
      const nx = x + (axis === 'x' ? dx / count : 0);
      const nz = z + (axis === 'z' ? dz / count : 0);
      if (!contains(layout.plot, nx, nz)) continue;
      const ny = floorAt(nx, nz, y);
      if (ny === null || walls.some(box => intersects(box, nx, nz, ny))) continue;
      x = nx; z = nz; y = ny;
    }
  }
  return { x, y, z };
}

export function startingPosition(floor, outside = false) {
  const [x, z] = outside ? layout.outsideSpawn : layout.floorSpawns[floor];
  return { x, y: floor * storey, z };
}
