import assert from 'node:assert/strict';
import { test } from 'node:test';
import { attemptMove, bounds, contains, doorFor, floorAt, floorTiles, layout, startingPosition } from './navigation.js';

function endAt(from, x, z) {
  return attemptMove(from, x - from.x, z - from.z);
}
const close = (a, b) => Math.abs(a - b) < 0.11;

function reachableRooms(floor) {
  const step = 0.35;
  const spawn = startingPosition(floor);
  const cells = [[0, 0, spawn]];
  const seen = new Set(['0,0']);
  const reached = new Set();
  for (let i = 0; i < cells.length; i++) {
    const [gx, gz, pos] = cells[i];
    for (const room of layout.floors[floor].rooms) {
      const [a, b, c, d] = room.rect;
      if (contains([a + 0.6, b + 0.6, c - 0.6, d - 0.6], pos.x, pos.z)) reached.add(room.name);
    }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const key = [gx + dx, gz + dz].join(',');
      if (seen.has(key)) continue;
      const tx = spawn.x + (gx + dx) * step;
      const tz = spawn.z + (gz + dz) * step;
      if (!contains(bounds, tx, tz)) continue;
      const next = endAt(pos, tx, tz);
      if (close(next.x, tx) && close(next.z, tz) && close(next.y, spawn.y)) {
        seen.add(key);
        cells.push([gx + dx, gz + dz, { x: tx, y: spawn.y, z: tz }]);
      }
    }
  }
  return reached;
}

for (const gate of layout.gates) test(gate.name + ' opens onto the plaza', () => {
  const outside = { x: gate.x, y: 0, z: 20 };
  const inside = endAt(outside, gate.x, 14);
  assert.ok(close(inside.z, 14));
  assert.ok(close(endAt(inside, gate.x, 20).z, 20));
});

for (const [floor, data] of layout.floors.entries()) {
  test(data.name + ' has a connected route from the landing to every room', () => {
    const reached = reachableRooms(floor);
    assert.deepEqual(data.rooms.filter(room => !reached.has(room.name)).map(room => room.name), []);
  });
  for (const room of data.rooms) test(data.name + ' / ' + room.name + ' door clears in both directions', () => {
    const { axis, center, fixed, side } = doorFor(room);
    const direction = ['north', 'west'].includes(side) ? -1 : 1;
    const outside = fixed + direction * 0.72;
    const inside = fixed - direction * 0.72;
    const point = (distance, along) => axis === 0 ? { x: along, z: distance } : { x: distance, z: along };
    const from = { ...point(outside, center), y: floor * layout.storey };
    const destination = point(inside, center);
    const entered = endAt(from, destination.x, destination.z);
    assert.ok(close(entered.x, destination.x) && close(entered.z, destination.z));
    const exited = endAt(entered, from.x, from.z);
    assert.ok(close(exited.x, from.x) && close(exited.z, from.z));
    const besideDoor = { ...point(outside, center + 1.3), y: from.y };
    const blocked = point(inside, center + 1.3);
    const stopped = endAt(besideDoor, blocked.x, blocked.z);
    assert.ok(!close(stopped.x, blocked.x) || !close(stopped.z, blocked.z));
  });
}

for (const stair of layout.stairs) for (let floor = 0; floor < 2; floor++) {
  test(stair.name + ' from floor ' + floor + ' works in both directions', () => {
    const [a, top, b, bottom] = stair.rect;
    const x = (a + b) / 2;
    const start = { x, y: floor * layout.storey, z: bottom + 0.75 };
    const up = endAt(start, x, top - 0.75);
    assert.ok(close(up.z, top - 0.75), JSON.stringify(up));
    assert.ok(close(up.y, (floor + 1) * layout.storey), JSON.stringify(up));
    const down = endAt(up, x, start.z);
    assert.ok(close(down.z, start.z), JSON.stringify(down));
    assert.ok(close(down.y, start.y), JSON.stringify(down));
  });
}

test('upper slabs have openings for stairs and courtyards, and a solid roof covers the stairwells', () => {
  for (const stair of layout.stairs) {
    const x = (stair.rect[0] + stair.rect[2]) / 2;
    const z = (stair.rect[1] + stair.rect[3]) / 2;
    assert.ok(!floorTiles(1).some(tile => contains(tile, x, z)));
    assert.ok(floorTiles(3, true).some(tile => contains(tile, x, z)));
  }
  for (const { rect } of layout.gardens) {
    const x = (rect[0] + rect[2]) / 2, z = (rect[1] + rect[3]) / 2;
    assert.equal(floorAt(x, z, layout.storey), null);
    assert.equal(floorAt(x, z, 0), 0);
  }
});

test('player does not pass through exterior glass or a solid facade', () => {
  assert.ok(endAt({ x: 0, z: 20, y: 0 }, 0, 13).z > bounds[3]);
  assert.ok(endAt({ x: 0, z: -15, y: layout.storey }, 0, -20).z > bounds[1]);
});
