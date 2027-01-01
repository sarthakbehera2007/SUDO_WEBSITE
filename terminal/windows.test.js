import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clampWindow, windowReducer } from './windows.js';

const init = { windows: [], focused: null, z: 0 };
const area = { width: 1440, height: 840 };
const reduce = (state, type, id, extra = {}) => windowReducer(state, { type, id, area, ...extra });

test('desktop windows open, focus, minimise, restore, maximise and close', () => {
  let state = reduce(init, 'open', 'terminal');
  state = reduce(state, 'open', 'files');
  assert.equal(state.focused, 'files');
  state = reduce(state, 'focus', 'terminal');
  assert.equal(state.focused, 'terminal');
  const originalBounds = state.windows[0].bounds;
  state = reduce(state, 'max', 'terminal');
  assert.equal(state.windows[0].max, true);
  state = reduce(state, 'max', 'terminal');
  assert.deepEqual(state.windows[0].bounds, originalBounds);
  state = reduce(state, 'min', 'terminal');
  assert.equal(state.windows[0].hidden, true);
  assert.equal(state.focused, 'files');
  state = reduce(state, 'open', 'terminal');
  assert.equal(state.windows[0].hidden, false);
  assert.equal(state.windows.length, 2);
  state = reduce(state, 'close', 'terminal');
  assert.equal(state.focused, 'files');
  state = reduce(state, 'desktop');
  assert.equal(state.focused, null);
  assert.ok(state.windows.every(window => window.hidden));
});
test('movement and resizing stay within phone, tablet and desktop bounds', () => {
  for (const size of [{ width: 320, height: 520 }, { width: 390, height: 720 }, { width: 600, height: 300 }, { width: 768, height: 940 }, area, { width: 1920, height: 1040 }]) {
    let state = reduce(init, 'open', 'terminal');
    state = reduce(state, 'area', 'terminal', { area: size });
    state = reduce(state, 'bounds', 'terminal', { area: size, bounds: { x: 2000, y: -20, width: 360, height: 330 } });
    let { x, y, width, height } = state.windows[0].bounds;
    assert.ok(x >= 0 && y >= 0 && x + width <= size.width && y + height <= size.height);
    state = reduce(state, 'bounds', 'terminal', { area: size, bounds: { x: -55, y: 999, width: 9000, height: 112 } });
    ({ x, y, width, height } = state.windows[0].bounds);
    assert.ok(x >= 0 && y >= 0 && x + width <= size.width && y + height <= size.height);
  }
  assert.deepEqual(clampWindow({ x: 30, y: 30, width: 1, height: 1 }, { width: 240, height: 205 }), { x: 0, y: 0, width: 240, height: 205 });
});
