import layout from './layout.json' with { type: 'json' };

const room = layout.floors[0].rooms.find(room => room.name === 'Admin Office');
const [left, north, right] = room.rect;
const midpoint = (left + right) / 2;
export const adminDesk = { x: midpoint, z: north + 1.72, top: 0.82 };
export const mainStation = {
  id: 'computer', label: 'Sit at the admin computer', x: midpoint - 0.5, z: adminDesk.z,
  seatZ: adminDesk.z + 0.91, screen: [midpoint - 0.5, 1.28, adminDesk.z - 0.11]
};
export const laptopStation = {
  id: 'admin-laptop', label: 'Sit at the laptop', x: midpoint + 1.15, z: adminDesk.z + 0.05,
  seatZ: adminDesk.z + 0.91, screen: [midpoint + 1.15, 0.946, adminDesk.z - 0.22]
};
export const staffStations = [
  { x: left + 1.17, z: north + 3.46, name: 'Administrative services', color: '#385950', skin: '#b77e60', action: 'type' },
  { x: right - 1.19, z: north + 3.52, name: 'Records desk', color: '#665b80', skin: '#ab7457', action: 'mouse' }
];

export const archivedMail = [
  {
    id: 'revalidation', sender: 'Campus Notice Desk', address: 'notices@campus-alerts.example',
    subject: 'Revalidate your open house listing', time: '16:31',
    preview: 'Your event is due for an account review.',
    body: 'Your SUDO Open House listing is due for a review. The page in this message claims that it can confirm the listing. The administrator saved a copy for this investigation.'
  },
  {
    id: 'booking', sender: 'SUIIT Campus Notices', address: 'notices@suiit.example',
    subject: 'SUDO Open House booking confirmed', time: '15:54',
    preview: 'Lab 02 is reserved. Guests are welcome.',
    body: 'The approved booking is Lab 02 at 5:00 p.m. Guests are welcome. See the saved campus directory in Browser for the official service address.'
  },
  {
    id: 'mira', sender: 'Mira', address: 'mira@suiit.example',
    subject: 'I saved the page', time: '16:39', preview: 'The screen is part of the evidence.',
    body: 'I saved a snapshot of the page that appeared. Compare it with the official booking and keep the original records. I left my handwritten note beside the monitor.'
  }
];

export const adminFiles = {
  'open-house.txt': 'Event: SUDO Open House\nRoom: Lab 02\nTime: 5:00 p.m.\nAdmission: Guests welcome',
  'handover.txt': 'Review the saved message in Inbox. Keep a working note and refer back to the physical evidence in the office.',
  'directory.txt': 'Official notices mailbox: notices@suiit.example\nOfficial notices site: https://notices.suiit.example/',
  'case-notes.txt': '',
};

export const adminPages = {
  directory: { url: 'https://notices.suiit.example/', title: 'Campus Notices Directory' },
  booking: { url: 'https://notices.suiit.example/open-house', title: 'Approved Open House Booking' },
  account: { url: 'https://campus-alerts.example/review', title: 'Saved account page' }
};

export function pageForAddress(raw) {
  const text = raw.trim().toLowerCase();
  return Object.entries(adminPages).find(([, page]) => {
    const hostPath = page.url.replace(/^https:\/\//, '').replace(/\/$/, '');
    return text.replace(/^https?:\/\//, '').replace(/\/$/, '') === hostPath;
  })?.[0] ?? null;
}

export function adminCommand(raw, draft) {
  const cmd = raw.trim().toLowerCase().replace(/\s+/g, ' ');
  if (cmd === 'clear') return { clear: true };
  if (cmd === 'help') return { echo: cmd, text: 'help · ls · status · date · cat <sample file> · clear' };
  if (cmd === 'ls') return { echo: cmd, text: Object.keys(adminFiles).join('  ') };
  if (cmd === 'status') return { echo: cmd, text: 'Offline case workspace · files and mail are local samples.' };
  if (cmd === 'date') return { echo: cmd, text: 'Open House day · 16:40 campus time' };
  if (cmd.startsWith('cat ') && Object.hasOwn(adminFiles, cmd.slice(4))) {
    const name = cmd.slice(4);
    return { echo: cmd, text: name === 'case-notes.txt' ? draft || '(empty)' : adminFiles[name] };
  }
  return { echo: 'Unknown command', text: 'Try help to see the simulated commands.' };
}
