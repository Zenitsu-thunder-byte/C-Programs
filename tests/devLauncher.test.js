import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const devLauncherUrl = new URL('../scripts/dev.mjs', import.meta.url);
const packageUrl = new URL('../package.json', import.meta.url);

test('development launcher avoids spawning Windows command files', async () => {
  const source = await readFile(devLauncherUrl, 'utf8');

  assert.doesNotMatch(source, /npm\.cmd/);
  assert.match(source, /node_modules\/vite\/bin\/vite\.js/);
  assert.match(source, /spawn\(process\.execPath/);
});

test('esbuild install script is explicitly reviewed', async () => {
  const packageJson = JSON.parse(await readFile(packageUrl, 'utf8'));
  assert.equal(packageJson.allowScripts?.['esbuild@0.21.5'], true);
});
