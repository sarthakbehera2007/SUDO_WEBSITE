import { eyeHeight, layout, walls, contains } from './navigation.js';
import { hotspots } from './propLayout.js';

export const storageKey = 'sudo-campus-files-progress-v1';
export const flag = 'SUDO{account_zero}';
export const encodedNote = 'YXR0ZW5kYW5jZSBraW9zaw==';

export const clues = {
  noticeboard: {
    name: 'Open house notice',
    content: 'SUDO OPEN HOUSE: CANCELLED',
    detail: 'The digital notice contradicts your guest invitation.',
  },
  computer: {
    name: 'Admin workstation',
    content: 'YOUR ACCOUNT: 0',
    detail: 'The administrator opened a link in a message claiming to come from Campus Notices. The saved message came from notices@campus-alerts.example. The campus notice directory lists notices@suiit.example.',
  },
  note: {
    name: 'Mira’s note',
    content: encodedNote,
    detail: 'Mira copied this string from beneath the message. Open the case file on the Admin laptop to decode it.',
  },
};

export function restoreProgress(raw) {
  const empty = { mapTaken: false, found: [], completed: false, computerOn: true };
  try {
    const data = JSON.parse(raw);
    if (data?.mapTaken !== true) return empty;
    const found = Object.keys(clues).filter(id => Array.isArray(data.found) && data.found.includes(id));
    return { mapTaken: true, found, completed: data.completed === true && found.length === 3, computerOn: data.computerOn !== false };
  } catch {
    return empty;
  }
}

export function recordClue(progress, id, sourceOn = progress.computerOn) {
  if (!progress.mapTaken || !Object.hasOwn(clues, id) || progress.found.includes(id)) return progress;
  if (id === 'computer' && !sourceOn) return progress;
  return { ...progress, found: [...progress.found, id] };
}

export function submitLocation(progress, answer) {
  if (progress.completed) return { progress, message: 'Case findings already saved.' };
  if (progress.found.length !== Object.keys(clues).length) return { progress, message: 'Find all three clues before submitting your location.' };
  if (answer.trim().replace(/\s+/g, ' ').toLowerCase() !== 'attendance kiosk') {
    return { progress, message: 'That location doesn’t match the note. Try its decoded text.' };
  }
  return { progress: { ...progress, completed: true }, message: 'Location confirmed. The kiosk is marked on your map.' };
}

export function decodeNote(value) {
  const content = value.trim();
  if (!content || content.length > 256 || !/^[A-Za-z0-9+/]+={0,2}$/.test(content)) return null;
  try {
    const bytes = Uint8Array.from(atob(content), character => character.charCodeAt(0));
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch { return null; }
}

export function objective(progress) {
  if (progress.completed) return 'Visit the attendance kiosk';
  if (!progress.mapTaken) return 'Take the map at security reception';
  if (progress.found.length < 3) return 'Inspect the Admin Office';
  return 'Sit at the laptop and open the case file';
}

export function hintFor(progress) {
  if (!progress.mapTaken) return 'Use the Entry gate. The security desk is just inside on your left.';
  if (progress.completed) return 'The attendance kiosk is near the Exit gate. Open your map to see the marker.';
  if (!progress.found.includes('noticeboard')) return 'Look for the red cancellation notice on the inside wall of the Admin Office.';
  if (!progress.found.includes('computer')) return 'Sit at the admin computer or laptop. In Inbox, open the revalidation message and view its saved page.';
  if (!progress.found.includes('note')) return 'Look for the small paper on the desk, to the right of the monitor.';
  return 'Sit at the Admin laptop and open Case file. Load Mira’s note in the Base64 decoder, then enter the decoded location.';
}

// Reject interaction through walls and doors which are outside the line of sight.
function clearSight(position, absolute) {
  const originY = position.y + eyeHeight;
  const distance = Math.hypot(absolute[0] - position.x, absolute[1] - originY, absolute[2] - position.z);
  const count = Math.ceil(distance / 0.08);
  for (let i = 1; i < count - 1; i++) {
    const t = i / count;
    const y = originY + (absolute[1] - originY) * t;
    const x = position.x + (absolute[0] - position.x) * t;
    const z = position.z + (absolute[2] - position.z) * t;
    if (walls.some(wall => wall.kind !== 'prop' && y > wall.y0 && y < wall.y1 && contains(wall.rect, x, z))) return false;
  }
  return true;
}

export function focusObject(position, yaw, pitch, progress) {
  const facing = [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
  let best = null;
  let bestScore = -Infinity;
  for (const target of hotspots) {
    if (Math.abs(target.floor * layout.storey - position.y) > 0.7) continue;
    if (Object.hasOwn(clues, target.id) && !progress.mapTaken) continue;
    if (target.id === 'note' && progress.found.includes('note')) continue;
    const absolute = [target.at[0], target.at[1] + target.floor * layout.storey, target.at[2]];
    const offset = [absolute[0] - position.x, absolute[1] - (position.y + eyeHeight), absolute[2] - position.z];
    const distance = Math.hypot(...offset);
    if (distance < 0.005 || distance > target.reach) continue;
    const aim = facing.reduce((sum, axis, i) => sum + axis * offset[i], 0) / distance;
    if (aim < 0.68) continue;
    const score = aim * 2 - distance * 0.13;
    if (score > bestScore && clearSight(position, absolute)) {
      best = target;
      bestScore = score;
    }
  }
  return best;
}
