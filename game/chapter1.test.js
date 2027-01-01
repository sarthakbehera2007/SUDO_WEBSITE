import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodeNote, encodedNote, flag, focusObject, objective, recordClue, restoreProgress, submitLocation } from './chapter1.js';
import { attemptMove, eyeHeight, startingPosition } from './navigation.js';
import { hotspots } from './propLayout.js';

function aimedAt(position, id, progress) {
  const [x, y, z] = hotspots.find(object => object.id === id).at;
  const dx = x - position.x, dz = z - position.z;
  const pitch = Math.atan2(y - position.y - eyeHeight, Math.hypot(dx, dz));
  const yaw = Math.atan2(-dx, -dz);
  return focusObject(position, yaw, pitch, progress)?.id;
}

test('walk from the Entry gate through reception and reach each physical clue', () => {
  let player = startingPosition(0, true);
  const walk = (x, z) => {
    player = attemptMove(player, x - player.x, z - player.z);
    assert.ok(Math.hypot(player.x - x, player.z - z) < 0.11, JSON.stringify(player));
  };
  let progress = restoreProgress(null);
  walk(-4.5, 15.2);
  walk(-7.65, 15.2);
  assert.equal(aimedAt(player, 'reception', progress), 'reception');
  progress = { ...progress, mapTaken: true };
  walk(-10, 15.2);
  walk(-10, 7.9);
  walk(-17.5, 7.9);
  assert.equal(aimedAt(player, 'computer', progress), undefined);
  walk(-17.5, 5.07);
  walk(-19.55, 5.07);
  assert.equal(aimedAt(player, 'noticeboard', progress), 'noticeboard');
  progress = recordClue(progress, 'noticeboard');
  walk(-18.0, 1.65);
  assert.equal(aimedAt(player, 'computer', progress), 'computer');
  progress = recordClue(progress, 'computer');
  walk(-16.6, 1.65);
  assert.equal(aimedAt(player, 'note', progress), 'note');
  progress = recordClue(progress, 'note');
  assert.equal(decodeNote(encodedNote), 'attendance kiosk');
  assert.equal(submitLocation(progress, ' Library ').progress.completed, false);
  assert.equal(submitLocation(progress, ' ATTENDANCE KIOSK ').progress.completed, true);
  assert.equal(flag, 'SUDO{account_zero}');
});

test('power, duplicate clues, gate checks and corrupted saves are handled', () => {
  const empty = restoreProgress('invalid');
  assert.equal(objective(empty), 'Take the map at security reception');
  assert.equal(recordClue(empty, 'noticeboard'), empty);
  let progress = restoreProgress(JSON.stringify({ mapTaken: true, found: ['note', 'note', 'bogus'], completed: true, computerOn: false }));
  assert.deepEqual(progress.found, ['note']);
  assert.equal(progress.completed, false);
  assert.equal(recordClue(progress, 'note'), progress);
  assert.equal(recordClue(progress, 'computer'), progress);
  assert.equal(submitLocation(progress, 'attendance kiosk').progress.completed, false);
  progress = recordClue({ ...progress, computerOn: true }, 'computer');
  progress = recordClue(progress, 'noticeboard');
  const completed = submitLocation(progress, 'attendance    KIOSK').progress;
  assert.equal(completed.completed, true);
  assert.deepEqual(restoreProgress(JSON.stringify(completed)).found, ['noticeboard', 'computer', 'note']);
  assert.equal(restoreProgress(JSON.stringify(completed)).completed, true);
  assert.equal(decodeNote('not / base64?'), null);
  assert.equal(decodeNote('////'), null);
});
