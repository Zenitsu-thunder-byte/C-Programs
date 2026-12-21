import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('release 1.65.2 retires the mixed Phase 93 stylesheet from the landing cascade', async () => {
  const landing = await read('src/styles/landing.css');
  assert.doesNotMatch(landing, /phase93-whole-project-polish\.css/);
  assert.equal(existsSync(new URL('../src/styles/phase93-whole-project-polish.css', import.meta.url)), false);
});

test('release 1.65.2 keeps the desktop workspace in normal flex flow', async () => {
  const shell = await read('src/styles/dashboard-shell.css');
  assert.match(shell, /\.lumora-workspace\s*\{[\s\S]*?flex:\s*1 1 auto;[\s\S]*?min-width:\s*0;[\s\S]*?width:\s*auto;[\s\S]*?margin-left:\s*0;/);
});

test('no active stylesheet can double-count the sidebar with an 18rem workspace offset', async () => {
  const files = [
    'src/styles/landing.css',
    'src/styles/authenticated.css',
    'src/styles/dashboard-shell.css',
    'src/styles/authenticated-foundation.css',
    'src/styles/authenticated-refinements.css',
    'src/styles/workspace-final.css',
  ];
  const css = (await Promise.all(files.map(read))).join('\n');
  assert.doesNotMatch(css, /lumora-sidebar[^{}]*\+\s*\.lumora-workspace\s*\{[^}]*margin-left:\s*18rem/i);
  assert.doesNotMatch(css, /\.lumora-workspace\s*\{[^}]*margin-left:\s*18rem/i);
});

test('release 1.65.2 package metadata identifies the workspace gap repair', async () => {
  const pkg = JSON.parse(await read('package.json'));
  const [major, minor] = pkg.version.split('.').map(Number);
  assert.equal(major, 1);
  assert.ok(minor >= 65);
});
