const boot = document.querySelector('#boot');
const progress = document.querySelector('#progress');
const bootStatus = document.querySelector('#boot-status');
const systemState = document.querySelector('#system-state');
const transcript = document.querySelector('#transcript');
const commandInput = document.querySelector('#command');
const rooms = ['home', 'normal', 'terminal', 'game'];

function route(focus = true) {
  const destination = location.hash.slice(1);
  const current = rooms.includes(destination) ? destination : 'home';
  for (const room of rooms) document.getElementById(room).hidden = room !== current;
  if (focus) document.querySelector('#' + current + ' [tabindex="-1"]').focus();
}
window.addEventListener('hashchange', () => route());
route(false);

let timer;
function finishBoot() {
  clearInterval(timer);
  if (boot.open) boot.close();
  systemState.textContent = 'SYSTEM READY';
  route();
}
function startBoot() {
  if (typeof boot.showModal !== 'function') return;
  const stages = [
    [12, 'Initializing campus portal…'],
    [48, 'Loading mode selector…'],
    [80, 'Checking campus map…'],
    [100, 'Ready.']
  ];
  let stage = 0;
  function update() {
    const [value, label] = stages[stage];
    progress.value = value;
    bootStatus.textContent = label;
  }
  systemState.textContent = 'BOOTING';
  update();
  boot.showModal();
  const interval = matchMedia('(prefers-reduced-motion: reduce)').matches ? 100 : 390;
  timer = setInterval(() => {
    stage += 1;
    if (stage === stages.length) finishBoot();
    else update();
  }, interval);
}
document.querySelector('#skip').addEventListener('click', finishBoot);
document.querySelector('#restart').addEventListener('click', startBoot);
boot.addEventListener('cancel', event => {
  event.preventDefault();
  finishBoot();
});
if (!location.hash) startBoot();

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
const collect = document.querySelector('#collect');
collect.addEventListener('click', () => {
  const map = document.getElementById('campus-map');
  map.hidden = !map.hidden;
  collect.setAttribute('aria-expanded', String(!map.hidden));
  collect.textContent = map.hidden ? 'Show campus map' : 'Hide campus map';
});
