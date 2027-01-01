import assert from 'node:assert/strict';
import { test } from 'node:test';
import { adminCommand, adminPages, laptopStation, mainStation, pageForAddress } from './adminData.js';
import { focusObject, recordClue, restoreProgress } from './chapter1.js';
import { attemptMove, eyeHeight } from './navigation.js';

test('both chairs are reachable from the Admin Office aisle', () => {
  const progress = { ...restoreProgress(null), mapTaken: true };
  for (const device of [mainStation, laptopStation]) {
    let position = { x: -17.5, y: 0, z: 4.5 };
    position = attemptMove(position, device.x - position.x, 0);
    position = attemptMove(position, 0, device.seatZ + 0.43 - position.z);
    assert.ok(Math.abs(position.x - device.x) < 0.1, device.id);
    assert.ok(Math.abs(position.z - device.seatZ - 0.43) < 0.1, device.id);
    const pitch = Math.atan2(device.screen[1] - eyeHeight, position.z - device.screen[2]);
    assert.equal(focusObject(position, 0, pitch, progress)?.id, device.id);
  }
});

test('the laptop can collect the same clue if the main monitor is powered off', () => {
  const progress = { ...restoreProgress(null), mapTaken: true, computerOn: false };
  assert.equal(recordClue(progress, 'computer'), progress);
  const result = recordClue(progress, 'computer', true);
  assert.equal(result.computerOn, false);
  assert.deepEqual(result.found, ['computer']);
  assert.equal(recordClue(result, 'computer', true), result);
});

test('local pages and command outputs are allowlisted', () => {
  for (const [id, page] of Object.entries(adminPages)) assert.equal(pageForAddress(page.url), id);
  assert.equal(pageForAddress('https://live.example/'), null);
  assert.equal(pageForAddress('https://campus-alerts.example/review?foo=bar'), null);
  assert.equal(adminCommand('cat case-notes.txt', 'Working note').text, 'Working note');
  assert.equal(adminCommand('cat case-notes.txt && ls', '').echo, 'Unknown command');
  assert.equal(adminCommand('clear').clear, true);
});
