import club from './club.json' with { type: 'json' };

export { club };
export const home = '/home/guest';
export const themes = ['blue', 'matrix', 'amber'];
export const commands = [
  'help', 'about', 'mission', 'activities', 'events', 'ctf', 'projects', 'history',
  'team', 'join', 'contact', 'whoami', 'ls', 'cd', 'cat', 'pwd', 'open', 'theme', 'clear', 'gui', 'exit'
];
export const apps = ['terminal', 'files', 'browser', ...Object.keys(club)];
export const quick = ['help', 'about', 'events', 'team', 'join', 'clear'];

export function clubText(id) {
  const section = club[id];
  return [section.title, section.intro, ...section.items.map(([title, text]) => title + ' — ' + text)].join('\n\n');
}

const folders = {
  '/': ['home'],
  '/home': ['guest'],
  [home]: ['club', 'readme.txt'],
  [home + '/club']: Object.keys(club).map(name => name + '.txt')
};
const files = Object.fromEntries([
  [home + '/readme.txt', 'Welcome to SUDO.OS. This is a simulated guest session. Type help or open the Applications menu.'],
  ...Object.keys(club).map(id => [home + '/club/' + id + '.txt', clubText(id)])
]);

export function resolvePath(path, cwd = home) {
  const raw = path === '~' || path.startsWith('~/') ? home + path.slice(1) : path.startsWith('/') ? path : cwd + '/' + path;
  const parts = [];
  for (const segment of raw.split('/')) {
    if (segment === '..') parts.pop();
    else if (segment && segment !== '.') parts.push(segment);
  }
  return '/' + parts.join('/');
}

export function directory(path) {
  if (!Object.hasOwn(folders, path)) return null;
  return folders[path].map(name => {
    const target = resolvePath(name, path);
    return { name, path: target, folder: Object.hasOwn(folders, target) };
  });
}

export const fileText = path => Object.hasOwn(files, path) ? files[path] : null;
export const promptPath = cwd => cwd === home ? '~' : cwd.startsWith(home + '/') ? '~' + cwd.slice(home.length) : cwd;

function distance(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let previous = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const above = row[j];
      row[j] = Math.min(above + 1, row[j - 1] + 1, previous + Number(a[i - 1] !== b[j - 1]));
      previous = above;
    }
  }
  return row.at(-1);
}
function suggest(command) {
  const sorted = commands.map(name => [name, distance(command, name)]).sort((a, b) => a[1] - b[1]);
  return sorted[0][1] <= 2 ? sorted[0][0] : '';
}

export function execute(raw, { cwd = home, history = [], theme = 'blue' } = {}) {
  const text = raw.trim().toLowerCase();
  const [command, ...args] = text.split(/\s+/);
  if (!command) return { output: '' };
  if (!commands.includes(command)) {
    const match = suggest(command);
    return { output: match ? 'Command not found. Did you mean ' + match + '?' : 'Command not found. Type help.' };
  }
  if (Object.hasOwn(club, command)) return { output: clubText(command) };
  const argument = args[0];
  const path = resolvePath(argument ?? '.', cwd);
  switch (command) {
    case 'help': return { output: 'SUDO.OS guest terminal\n\n' + commands.join('  ') + '\n\nTab completes commands and paths. ↑/↓ recalls history. Ctrl+L clears.\nTry: ls, cd club, cat about.txt, open events, theme matrix' };
    case 'whoami': return { output: 'guest @ sudo' };
    case 'pwd': return { output: cwd };
    case 'history': return { output: history.map((item, i) => (i + 1) + '  ' + item).join('\n') || 'History is empty.' };
    case 'ls': {
      const list = directory(path);
      return { output: list ? list.map(item => item.name + (item.folder ? '/' : '')).join('  ') : fileText(path) !== null ? path.split('/').at(-1) : 'Path not found.' };
    }
    case 'cd': {
      const dest = argument ? path : home;
      return directory(dest) ? { cwd: dest, output: '' } : { output: 'Directory not found.' };
    }
    case 'cat': return { output: argument ? fileText(path) ?? 'File not found.' : 'Usage: cat <file>' };
    case 'open':
      if (!argument) return { output: 'Usage: open <app or file>\n' + apps.join('  ') };
      if (argument === 'normal') return { action: 'normal', output: '' };
      if (apps.includes(argument)) return { action: 'open', app: argument, output: 'Opening ' + argument + '…' };
      if (fileText(path) !== null || directory(path)) return { action: 'open', app: 'files', path, output: 'Opening ' + path + '…' };
      return { output: 'No local app or file matches. Try open without an argument.' };
    case 'theme':
      if (!argument) return { output: 'Current theme: ' + theme + '\nAvailable: ' + themes.join(', ') };
      return themes.includes(argument) ? { action: 'theme', theme: argument, output: 'Terminal theme set to ' + argument + '.' } : { output: 'Available themes: ' + themes.join(', ') };
    case 'clear': return { action: 'clear', output: '' };
    case 'gui': return { action: 'normal', output: '' };
    case 'exit': return { action: 'close', output: '' };
    default: return { output: '' };
  }
}

export function complete(input, cwd) {
  const value = input.trimStart().toLowerCase();
  const match = /^(\S+)(\s+)(.*)$/.exec(value);
  if (!match) return commands.filter(name => name.startsWith(value));
  const [, command, , remainder] = match;
  if (command === 'theme') return themes.filter(name => name.startsWith(remainder)).map(name => 'theme ' + name);
  let names = [];
  if (['ls', 'cd', 'cat', 'open'].includes(command)) {
    const separator = remainder.lastIndexOf('/');
    const prefix = separator >= 0 ? remainder.slice(0, separator + 1) : '';
    const part = remainder.slice(separator + 1);
    const entries = directory(resolvePath(prefix || '.', cwd)) ?? [];
    names = entries.filter(item => item.name.startsWith(part) && (command !== 'cd' || item.folder))
      .map(item => prefix + item.name + (item.folder ? '/' : ''));
    if (command === 'open' && !prefix) names.push(...apps.filter(name => name.startsWith(part)));
  }
  return [...new Set(names)].map(name => command + ' ' + name);
}
