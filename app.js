const transcript = document.querySelector('#transcript');
const commandInput = document.querySelector('#command');
const bootLog = document.querySelector('#boot-log');
const bootAnnouncement = document.querySelector('#boot-announcement');
const ready = document.querySelector('#boot-ready');
const skipBoot = document.querySelector('#skip');
let bootTimer;
const rooms = ['home', 'normal', 'terminal', 'game'];
let gameModule;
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

function route(focus = true) {
  const destination = location.hash.slice(1);
  const current = rooms.includes(destination) ? destination : 'home';
  for (const room of rooms) document.getElementById(room).hidden = room !== current;
  document.body.classList.toggle('launcher-view', current === 'home');
  document.body.classList.toggle('game-view', current === 'game');
  routeVersion += 1;
  if (current === 'game') openCampus(routeVersion);
  else gameModule?.unmountCampus();
  if (focus && current === 'game') document.querySelector('#game .back').focus();
  else if (focus && (current !== 'home' || !ready.hidden)) document.querySelector('#' + current + ' [tabindex="-1"]').focus();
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
document.querySelector('#restart').addEventListener('click', () => {
  location.hash = '';
  route(false);
  startBoot(true);
});
if (!location.hash) startBoot();
else finishBoot();

const output = new Map([
  ['help', 'help · about · map · status · normal · play · clear · exit'],
  ['about', 'SUDO is the Cyber Security Society at SUIIT. Explore workshops, CTFs and research in Normal Mode.'],
  ['map', 'Ground floor: Security Desk, Admin Office, Attendance Kiosk\nFirst floor: Library, Exam Cell\nSecond floor: Lab 02, CCTV Room'],
  ['status', 'Portal ready. Guest session active.']
]);
const destinations = new Map([['normal', '#normal'], ['play', '#game'], ['exit', '#']]);
function runCommand(value) {
  const command = value.trim().toLowerCase();
  commandInput.value = '';
  if (!command) return;
  if (destinations.has(command)) {
    location.hash = destinations.get(command);
    return;
  }
  if (command === 'clear') transcript.textContent = '';
  else {
    const label = output.has(command) ? command : 'unrecognized command';
    const reply = output.get(command) ?? 'Try help for the command list.';
    transcript.textContent = (transcript.textContent + '\n\n$ ' + label + '\n' + reply).slice(-7000);
    transcript.scrollTop = transcript.scrollHeight;
  }
  commandInput.focus();
}
document.querySelector('#command-form').addEventListener('submit', event => {
  event.preventDefault();
  runCommand(commandInput.value);
});
for (const button of document.querySelectorAll('[data-command]')) {
  button.addEventListener('click', () => runCommand(button.dataset.command));
}
