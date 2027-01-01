import React from 'react';

const strokes = {
  apps: 'M4 4h6v6H4zm10 0h6v6h-6zM4 14h6v6H4zm10 0h6v6h-6z',
  terminal: 'M4 5h16v14H4zm3 4 3 3-3 3m6 0h4',
  files: 'M3 6h7l2 3h9v10H3z',
  browser: 'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0zm0 0h18m-9-9c-4 4-4 14 0 18m0-18c4 4 4 14 0 18',
  about: 'M12 3 4 7v5c0 4 3 7 8 9 5-2 8-5 8-9V7zM12 11v5m0-8v.2',
  events: 'M3 6h18v15H3zM3 10h18M8 3v5m8-5v5m-9 6h2m3 0h2m3 0h1m-11 3h2m3 0h2',
  projects: 'M4 7h16v13H4zM8 7V4h8v3M4 12h16m-10 0v2h4v-2',
  team: 'M9 12a3 3 0 1 0 0-6 3 3 0 1 0 0 6zm-6 7c0-3 2-5 6-5s6 2 6 5m0-12a3 3 0 0 1 0 5m2 2c3 0 4 2 4 5',
  ctf: 'M5 21V4m0 1c5-4 8 3 14 0v10c-6 3-9-4-14 0',
  join: 'M11 13a4 4 0 1 0 0-8 4 4 0 1 0 0 8zm-7 7c0-4 3-5 7-5 2 0 3 .4 4 1m3-6v8m-4-4h8',
  normal: 'M3 4h18v13H3zm5 17h8m-4-4v4M7 8h10m-10 4h6',
  mission: 'm3 11 18-8-8 18-2-8z',
  activities: 'M3 12h4l2-6 4 13 2-7h6',
  contact: 'M3 6h18v12H3zm0 0 9 7 9-7',
  network: 'M3 9a14 14 0 0 1 18 0M6 12a9 9 0 0 1 12 0m-9 3a5 5 0 0 1 6 0m-3 3h.1',
  sound: 'M3 10h4l5-5v14l-5-5H3zm13-1c2 1 2 5 0 6m3-9c4 3 4 9 0 12',
  battery: 'M3 7h16v10H3zm18 3v4M6 10h10v4H6z',
  power: 'M12 2v10m-5-7a8 8 0 1 0 10 0',
  down: 'm6 9 6 6 6-6',
  minimize: 'M5 15h14',
  maximize: 'M5 5h14v14H5z',
  restore: 'M5 8h11v11H5zm3 0V5h11v11h-3',
  close: 'm6 6 12 12m0-12L6 18',
  file: 'M5 3h9l5 5v13H5zm9 0v6h5M8 13h8m-8 4h7',
  settings: 'M12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8zm0-5v3m0 12v3M3 12h3m12 0h3M5 5l2 2m10 10 2 2m0-14-2 2M7 17l-2 2'
};

export function Icon({ name, size = 18 }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65"
    strokeLinecap="round" strokeLinejoin="round"><path d={strokes[name] ?? strokes.file} /></svg>;
}

export function Emblem() {
  return <svg aria-hidden="true" viewBox="0 0 440 445" className="desk-emblem" fill="none">
    <defs><linearGradient id="emblem-tone" x1="14%" y1="0%" x2="90%" y2="100%"><stop stopColor="#77afff" /><stop offset="1" stopColor="#315083" stopOpacity=".42" /></linearGradient></defs>
    <path d="M220 24 387 89v124c0 85-67 144-167 206C120 357 53 298 53 213V89z" stroke="url(#emblem-tone)" strokeWidth="3"/>
    <path d="M220 58 356 110v101c0 69-54 122-136 175C138 333 84 280 84 211V110z" stroke="url(#emblem-tone)" strokeWidth="1.5"/>
    <path d="m157 148 55 60-55 57m82 1h62M133 119h174m-156 186h138" stroke="url(#emblem-tone)" strokeWidth="13" strokeLinecap="square"/>
    <path d="M8 150h28m-14-14v28m380 128h28m-14-14v28M344 47h16m-8-8v16" stroke="#4177c4" strokeWidth="1.4"/>
  </svg>;
}
