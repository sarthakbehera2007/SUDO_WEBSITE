import layout from './layout.json' with { type: 'json' };
import { adminDesk, mainStation, laptopStation, staffStations } from './adminData.js';

const find = (floor, name) => layout.floors[floor].rooms.find(room => room.name === name).rect;
const [ax, az, ax2, az2] = find(0, 'Admin Office');
const adminMid = (ax + ax2) / 2;
const [srvX, srvZ] = find(1, 'Server Room');
const [ccX, ccZ, ccX2] = find(1, 'CCTV Room');
const ccMid = (ccX + ccX2) / 2;
const [rx, rz, rx2, rz2] = layout.lobby.desks[0].rect;
const [kx, , kx2, kz2] = layout.lobby.desks[1].rect;

export const mapPosition = [(rx + rx2) / 2, rz2 + 0.16];
export const kioskPosition = [(kx + kx2) / 2, kz2 + 0.19];
export const lab02 = find(1, 'Lab 02');
export const adminPosition = [adminMid, az2];
export const racks = Array.from({ length: 4 }, (_, i) => [srvX + 1.45 + (i % 2) * 2.15, srvZ + 3 + Math.floor(i / 2) * 2.1]);

export const portableItems = {
  'desk-mug': { name: 'mug', at: [adminMid - 1.37, 0.92, az + 1.79], floor: 0 },
  'desk-folder': { name: 'folder', at: [adminMid + 1.43, 0.85, az + 2.09], floor: 0 },
};
export const lampPosition = [adminMid + 1.37, 0.96, az + 1.42];

export const hotspots = [
  { id: 'reception', label: 'Take the campus map', floor: 0, at: [mapPosition[0], 1.24, rz2 + 0.08], reach: 2.15 },
  { id: 'noticeboard', label: 'Open house noticeboard', floor: 0, at: [adminMid - 2.1, 1.85, az2 - 0.19], reach: 2.35 },
  { id: mainStation.id, label: mainStation.label, floor: 0, at: [mainStation.x, 1.2, mainStation.screen[2] + 0.13], reach: 2.3 },
  { id: laptopStation.id, label: laptopStation.label, floor: 0, at: [laptopStation.x, 0.98, laptopStation.screen[2] + 0.15], reach: 2.15 },
  { id: 'note', label: 'Pick up Mira’s note', floor: 0, at: [adminMid + 0.9, 0.89, az + 2.18], reach: 2.1 },
  { id: 'mira', label: 'Ask Mira about the case', floor: 0, at: [ax2 - 1.05, 1.32, az2 - 1.77], reach: 2.15 },
  { id: 'kiosk', label: 'Use attendance kiosk', floor: 0, at: [kioskPosition[0], 1.44, kioskPosition[1]], reach: 2.06 },
  { id: 'servers', label: 'Cycle rack status', floor: 1, at: [racks[0][0] + 0.6, 1.42, racks[0][1]], reach: 2.1 },
  { id: 'cctv', label: 'Switch CCTV channel', floor: 1, at: [ccMid, 1.43, ccZ + 1.86], reach: 2.35 },
  { id: 'desk-lamp', label: 'Toggle desk lamp', floor: 0, at: lampPosition, reach: 1.7 },
  ...Object.entries(portableItems).map(([id, item]) => ({ id, label: 'Pick up ' + item.name, at: item.at, floor: item.floor, reach: 1.45 }))
];

export const cameraPlacements = [
  { name: 'CAM 01 / Entry', position: [-3.2, 2.76, 16.95], yaw: 0.85 },
  { name: 'CAM 02 / Admin corridor', position: [adminMid + 2.1, 2.93, az2 + 0.16], yaw: -0.84 },
  { name: 'CAM 03 / Courtyard', position: [-7.9, layout.storey + 2.42, 3.88], yaw: 2.25 },
  { name: 'CAM 04 / East gate', position: [8.6, 2.85, 16.93], yaw: -0.72 },
  { name: 'CAM 05 / Upper hall', position: [-7.8, 2 * layout.storey + 2.83, 4.15], yaw: 0.6 }
];

export const figures = [
  { position: [13.8, 0, 25.3], color: '#526382', yaw: -2.5, skin: '#b3825b' }
];

function collision(x, z, width, depth, height, floor = 0) {
  const y0 = floor * layout.storey;
  return { rect: [x - width / 2, z - depth / 2, x + width / 2, z + depth / 2], y0, y1: y0 + height, kind: 'prop' };
}

export const propColliders = [
  collision(adminMid, az + 1.72, 3.4, 0.95, 0.83),
  ...staffStations.flatMap(({ x, z }) => [collision(x, z, 1.28, 0.69, 0.82), collision(x, z + 0.76, 0.4, 0.37, 1.38)]),
  collision(ax2 - 1.05, az2 - 2.49, 1.28, 0.70, 0.82),
  collision(ccMid, ccZ + 1.34, 3.9, 0.85, 0.85, 1),
  ...racks.map(([x, z]) => collision(x, z, 1.08, 1, 2.35, 1)),
];

export const workstation = adminDesk;
export const cctvDesk = { x: ccMid, z: ccZ + 1.34, y: layout.storey };

export const caseStops = [
  { name: 'Security Reception', floor: 0, position: [mapPosition[0], mapPosition[1] + 1.5], objects: ['reception'] },
  { name: 'Admin Office', floor: 0, position: [adminPosition[0], adminPosition[1] - 1.18], objects: ['mira', 'noticeboard', 'computer', 'note', 'admin-laptop', 'desk-lamp'] },
  { name: 'Attendance Kiosk', floor: 0, position: [kioskPosition[0], kioskPosition[1] + 1.25], objects: ['kiosk'] },
  { name: 'Server Room', floor: 1, position: [srvX + 4.5, srvZ + 1.5], objects: ['servers'] },
  { name: 'CCTV Room', floor: 1, position: [ccMid, ccZ + 3.3], objects: ['cctv'] }
];
