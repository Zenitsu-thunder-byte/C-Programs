import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('Garden help is reachable from the visible route tools', async () => {
  const garden = await read('src/components/EnhancedPages.jsx');
  assert.match(garden, /garden-route-tabs-shell[\s\S]*garden-route-tools/);
  assert.match(garden, /aria-controls="garden-how-to-play"/);
  assert.match(garden, /className="garden-scene-guide"/);
  assert.match(garden, /event\.key === 'Escape'/);
  assert.equal((garden.match(/id="garden-how-to-play"/g) || []).length, 1);
});

test('shared responsive drawers trap focus and expose dialog state', async () => {
  const workspace = await read('src/components/workspace/WorkspacePrimitives.jsx');
  assert.match(workspace, /focusableItems/);
  assert.match(workspace, /event\.shiftKey && document\.activeElement === first/);
  assert.match(workspace, /document\.activeElement === last/);
  assert.match(workspace, /aria-haspopup="dialog"/);
  assert.match(workspace, /aria-expanded=\{open\}/);
  assert.match(workspace, /aria-controls=\{panelId\}/);
  assert.match(workspace, /trigger\?\.focus\(\)/);
});

test('dashboard follows the visual viewport and focuses route headings', async () => {
  const shell = await read('src/components/dashboard/DashboardShell.jsx');
  assert.match(shell, /window\.visualViewport/);
  assert.match(shell, /--florivow-viewport-height/);
  assert.match(shell, /workspace\?\.querySelector\('h1'\)/);
  assert.match(shell, /heading\.focus\(\{ preventScroll: true \}\)/);
  assert.match(shell, /workspaceRef\.current\?\.focus\(\{ preventScroll: true \}\)/);
});

test('final release gate owns safe areas, touch targets, reflow, and reduced motion', async () => {
  const [manifest, css] = await Promise.all([
    read('src/styles/authenticated.css'),
    read('src/styles/release-159-mobile-accessibility.css'),
  ]);
  assert.ok(manifest.indexOf('release-159-mobile-accessibility.css') > manifest.indexOf('workspace-final.css'));
  assert.match(css, /env\(safe-area-inset-bottom\)/);
  assert.match(css, /min-height:\s*2\.75rem/);
  assert.match(css, /grid-template-columns:\s*repeat\(3, minmax\(0, 1fr\)\)/);
  assert.match(css, /font-size:\s*16px/);
  assert.match(css, /max-height:\s*calc\(var\(--florivow-viewport-height/);
  assert.match(css, /html\[data-reduced-motion="true"\]/);
  assert.match(css, /@media \(prefers-contrast: more\), \(forced-colors: active\)/);
});
