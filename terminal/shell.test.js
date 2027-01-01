import assert from 'node:assert/strict';
import { test } from 'node:test';
import { apps, club, commands, complete, directory, execute, fileText, home, quick, resolvePath, themes } from './shell.js';

test('every supported command returns the expected local result', () => {
  const outputs = {
    help: /SUDO.OS/, history: /1  help/, whoami: /guest @ sudo/, ls: /club\//, cd: /./,
    cat: /simulated guest session/, pwd: /\/home\/guest/, open: /Opening events/,
    theme: /Current theme: blue/, clear: /./, gui: /./, exit: /./
  };
  for (const id of Object.keys(club)) assert.match(execute(id).output, new RegExp(club[id].title));
  assert.deepEqual([...Object.keys(club), ...Object.keys(outputs)].sort(), [...commands].sort());
  for (const [name, pattern] of Object.entries(outputs)) {
    const raw = { cd: 'cd club', cat: 'cat readme.txt', open: 'open events' }[name] ?? name;
    const result = execute(raw, { history: ['help'] });
    if (name === 'cd') assert.equal(result.cwd, home + '/club');
    else if (name === 'clear') assert.equal(result.action, 'clear');
    else if (name === 'gui') assert.equal(result.action, 'normal');
    else if (name === 'exit') assert.equal(result.action, 'close');
    else assert.match(result.output, pattern);
  }
});
test('quick controls, every desktop app and three themes have valid commands', () => {
  for (const name of quick) assert.notEqual(execute(name).output, 'Command not found.');
  for (const app of apps) assert.deepEqual(execute('open ' + app), { action: 'open', app, output: 'Opening ' + app + '…' });
  for (const theme of themes) assert.equal(execute('theme ' + theme).theme, theme);
  assert.equal(execute('open normal').action, 'normal');
  assert.equal(execute('theme red').action, undefined);
});
test('paths, completion, missing files and typos stay in the virtual filesystem', () => {
  assert.equal(resolvePath('~/club/../readme.txt'), home + '/readme.txt');
  assert.equal(resolvePath('..', '/'), '/');
  assert.equal(execute('open club/events.txt').path, home + '/club/events.txt');
  assert.equal(execute('open club').path, home + '/club');
  assert.match(execute('cat club/team.txt').output, /Name pending/);
  assert.deepEqual(complete('he', home), ['help']);
  assert.deepEqual(complete('cd c', home), ['cd club/']);
  assert.deepEqual(complete('cat club/e', home), ['cat club/events.txt']);
  assert.deepEqual(complete('theme am', home), ['theme amber']);
  assert.match(execute('evnts').output, /Did you mean events/);
  assert.equal(directory('/etc'), null);
  assert.equal(fileText('/etc/passwd'), null);
  for (const raw of ['open https://outside.example', 'cat ../../etc/passwd', 'curl https://outside.example', 'ls; rm -rf /']) {
    assert.equal(execute(raw).action, undefined);
  }
});
