const bootLog = document.querySelector('#boot-log');
const bootAnnouncement = document.querySelector('#boot-announcement');
const ready = document.querySelector('#boot-ready');
const skipBoot = document.querySelector('#skip');
let bootTimer;
const rooms = ['home', 'normal', 'terminal', 'game'];
let gameModule;
let terminalModule;
let normalModule;
const normalRoot = document.querySelector('#normal-root');
const terminalRoot = document.querySelector('#terminal-root');
let routeVersion = 0;
const campusRoot = document.querySelector('#campus-root');

async function openCampus(version) {
  try {
    gameModule ??= await import('./game/Campus.jsx');
    if (version === routeVersion) gameModule.mountCampus(campusRoot);
  } catch (error) {
    if (version !== routeVersion) return;
    campusRoot.textContent = 'The 3D campus could not load. Reload to try again.';
    console.error(error);
  }
}

async function openTerminal(version) {
  try {
    terminalModule ??= await import('./terminal/Desktop.jsx');
    if (version !== routeVersion) return;
    terminalModule.mountTerminal(terminalRoot, {
      onNormal: () => { location.hash = '#normal'; },
      onExit: () => { location.hash = ''; },
      onRestart: restartBoot,
    });
  } catch (error) {
    if (version !== routeVersion) return;
    terminalRoot.textContent = 'SUDO.OS could not load. Reload to try again.';
    console.error(error);
  }
}

async function openNormal(version, section, focus) {
  try {
    normalModule ??= await import('./normal/Society.jsx');
    if (version === routeVersion) normalModule.mountNormal(normalRoot, section, focus);
  } catch (error) {
    if (version !== routeVersion) return;
    normalRoot.textContent = 'The society page could not load. Reload to try again.';
    console.error(error);
  }
}

function route(focus = true) {
  const destination = location.hash.slice(1);
  const normalSection = destination.startsWith('normal/') ? destination.slice(7) : '';
  const current = normalSection ? 'normal' : rooms.includes(destination) ? destination : 'home';
  for (const room of rooms) document.getElementById(room).hidden = room !== current;
  document.body.classList.toggle('normal-view', current === 'normal');
  document.body.classList.toggle('launcher-view', current === 'home');
  document.body.classList.toggle('game-view', current === 'game');
  document.body.classList.toggle('terminal-view', current === 'terminal');
  routeVersion += 1;
  if (current === 'normal') openNormal(routeVersion, normalSection, focus);
  else normalModule?.unmountNormal();
  if (current === 'game') openCampus(routeVersion);
  else gameModule?.unmountCampus();
  if (current === 'terminal') openTerminal(routeVersion);
  else terminalModule?.unmountTerminal();
  if (focus && current === 'terminal') terminalRoot.focus();
  else if (focus && current === 'game') document.querySelector('#game .back').focus();
  else if (focus && current === 'home' && !ready.hidden) document.querySelector('#' + current + ' [tabindex="-1"]').focus();
}
window.addEventListener('hashchange', () => route());
route(false);

const bootMessages = [
  ['BOOT', 'Initializing SUDO.OS'],
  [' OK ', 'Guest session ready'],
  [' OK ', 'Club portal loaded'],
  [' OK ', 'Terminal loaded'],
  [' OK ', 'Campus map loaded'],
  ['DONE', 'Choose a mode']
];

function addBootLine(index) {
  const [status, message] = bootMessages[index];
  const line = document.createElement('li');
  const label = document.createElement('span');
  label.textContent = '[' + status + ']';
  line.append(label, ' ' + message);
  bootLog.append(line);
}

function finishBoot(moveFocus = false) {
  clearInterval(bootTimer);
  for (let index = bootLog.children.length; index < bootMessages.length; index += 1) {
    addBootLine(index);
  }
  skipBoot.hidden = true;
  ready.hidden = false;
  bootAnnouncement.textContent = 'Boot complete. Normal, Terminal and Game are ready.';
  if (moveFocus) document.querySelector('#main-title').focus();
}

function startBoot(moveFocus = false) {
  clearInterval(bootTimer);
  bootLog.textContent = '';
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    finishBoot(moveFocus);
    return;
  }
  ready.hidden = true;
  skipBoot.hidden = false;
  bootAnnouncement.textContent = 'Booting SUDO.OS.';
  if (moveFocus) skipBoot.focus();
  let index = 0;
  addBootLine(index);
  bootTimer = setInterval(() => {
    index += 1;
    addBootLine(index);
    if (index === bootMessages.length - 1) finishBoot(document.activeElement === skipBoot);
  }, 260);
}

skipBoot.addEventListener('click', () => finishBoot(true));
function restartBoot() {
  location.hash = '';
  route(false);
  startBoot(true);
}
document.querySelector('#restart').addEventListener('click', restartBoot);
if (!location.hash) startBoot();
else finishBoot();
