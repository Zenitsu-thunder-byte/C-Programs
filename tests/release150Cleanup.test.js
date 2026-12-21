import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('release 1.50 keeps one canonical activity-image source and removes the duplicate atlas folder', async () => {
  const visuals = await read('src/activityVisuals.js');
  assert.match(visuals, /assets\/habits\/running\.webp/);
  assert.match(visuals, /export const ACTIVITY_VISUALS/);
  assert.equal(existsSync(new URL('../src/assets/activities/', import.meta.url)), false);
});

test('local storage state avoids redundant updates and keeps a stable setter per scoped key', async () => {
  const hooks = await read('src/hooks.js');
  assert.match(hooks, /const initialValueRef = useRef\(initialValue\)/);
  assert.match(hooks, /Object\.is\(resolvedValue, currentValue\)/);
  assert.match(hooks, /\}, \[key\]\);/);
});

test('development startup recovers safely when the preferred API port is occupied', async () => {
  const dev = await read('scripts/dev.mjs');
  const vite = await read('vite.config.js');
  const server = await read('server/index.mjs');

  assert.match(dev, /async function resolveApiPort/);
  assert.match(dev, /async function isFlorivowApi/);
  assert.match(dev, /FLORIVOW_API_PORT/);
  assert.match(dev, /Starting Florivow API on \$\{port\} instead/);
  assert.match(vite, /process\.env\.FLORIVOW_API_PORT/);
  assert.match(vite, /target:\s*`http:\/\/127\.0\.0\.1:\$\{apiPort\}`/);
  assert.match(server, /EADDRINUSE/);
});

test('release polish stays in order inside the consolidated final workspace bridge', async () => {
  const [manifest, bridge] = await Promise.all([
    read('src/styles/authenticated.css'),
    read('src/styles/workspace-final.css'),
  ]);
  assert.match(manifest, /workspace-final\.css/);
  assert.doesNotMatch(manifest, /phase104-expert-ux-repair\.css|release-150-polish\.css/);
  assert.ok(bridge.indexOf('Source: phase104-expert-ux-repair.css') < bridge.indexOf('Source: release-150-polish.css'));
  assert.ok(bridge.indexOf('Source: release-150-polish.css') < bridge.indexOf('Source: phase105-tile-workspace-redesign.css'));
});
