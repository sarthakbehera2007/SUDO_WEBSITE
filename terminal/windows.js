export const mobileWidth = 700;
const minimum = { width: 310, height: 260 };

export function clampWindow(bounds, area) {
  const width = Math.min(Math.max(Math.min(minimum.width, area.width), bounds.width), area.width);
  const height = Math.min(Math.max(Math.min(minimum.height, area.height), bounds.height), area.height);
  return { x: Math.max(0, Math.min(bounds.x, area.width - width)), y: Math.max(0, Math.min(bounds.y, area.height - height)), width, height };
}

function initialBounds(area, count, app) {
  const width = Math.min(app === 'terminal' ? 780 : 700, area.width * (area.width > 980 ? 0.69 : 0.87));
  const height = Math.min(app === 'terminal' ? 500 : 520, area.height * 0.81);
  return clampWindow({ x: (area.width - width) / 2 + 32 + count % 4 * 14, y: (area.height - height) / 2 - 12 + count % 4 * 12, width, height }, area);
}

export function windowReducer(state, change) {
  const { windows, focused, z } = state;
  if (change.type === 'desktop') return { ...state, focused: null, windows: windows.map(w => ({ ...w, hidden: true })) };
  if (change.type === 'area') return { ...state, windows: windows.map(w => ({ ...w, bounds: clampWindow(w.bounds, change.area) })) };
  const item = windows.find(w => w.id === change.id);
  const update = (next, extra = {}) => ({ ...state, ...extra, windows: windows.map(w => w.id === change.id ? { ...w, ...next } : w) });
  if (change.type === 'open') {
    if (item) return update({ hidden: false, z: z + 1, path: change.path ?? item.path, request: change.path ? z + 1 : item.request }, { focused: item.id, z: z + 1 });
    return { windows: [...windows, { id: change.id, z: z + 1, hidden: false, max: false, path: change.path, request: z + 1,
      bounds: initialBounds(change.area, windows.length, change.id) }], z: z + 1, focused: change.id };
  }
  if (!item) return state;
  if (change.type === 'focus') return focused === item.id && !item.hidden ? state : update({ hidden: false, z: z + 1 }, { focused: item.id, z: z + 1 });
  if (change.type === 'max') return update({ max: !item.max, hidden: false, z: z + 1 }, { focused: item.id, z: z + 1 });
  if (change.type === 'bounds') return update({ bounds: clampWindow(change.bounds, change.area) });
  if (change.type === 'close' || change.type === 'min') {
    const next = change.type === 'close' ? windows.filter(w => w.id !== item.id) : windows.map(w => w.id === item.id ? { ...w, hidden: true } : w);
    const top = next.filter(w => !w.hidden).sort((a, b) => b.z - a.z)[0];
    return { ...state, windows: next, focused: focused === item.id ? top?.id ?? null : focused };
  }
  return state;
}
