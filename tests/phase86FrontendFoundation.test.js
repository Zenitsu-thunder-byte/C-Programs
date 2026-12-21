import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const manifest = readFileSync(new URL('../src/styles/authenticated.css', import.meta.url), 'utf8');
const foundation = readFileSync(new URL('../src/styles/authenticated-foundation.css', import.meta.url), 'utf8');
const shell = readFileSync(new URL('../src/components/dashboard/DashboardShell.jsx', import.meta.url), 'utf8');
const pwa = readFileSync(new URL('../src/pwa.js', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
const vite = readFileSync(new URL('../vite.config.js', import.meta.url), 'utf8');

const legacyImports = [
  'phase79-premium-workspace.css',
  'phase80-garden-polish.css',
  'phase82-harvest-workspace.css',
  'phase83-garden-visual-refinement.css',
  'phase84-right-panel-reference.css',
  'phase85-cross-page-polish.css',
];

test('Phase 86 ships one consolidated authenticated visual foundation', () => {
  assert.match(manifest, /authenticated-foundation\.css/);
  for (const legacy of legacyImports) assert.doesNotMatch(manifest, new RegExp(legacy.replace('.', '\\.')));
  for (const marker of ['Phase 79', 'Phase 80', 'Phase 82', 'Phase 83', 'Phase 84', 'Phase 85', 'Phase 86']) {
    assert.match(foundation, new RegExp(marker));
  }
});

test('service worker caches are versioned and stale local development workers are removed', () => {
  assert.match(vite, /__APP_VERSION__/);
  assert.match(pwa, /sw\.js\?v=\$\{encodeURIComponent\(__APP_VERSION__\)\}/);
  assert.match(pwa, /clearDevelopmentServiceWorkers/);
  assert.match(pwa, /getRegistrations\(\)/);
  assert.match(sw, /searchParams\.get\('v'\)/);
  assert.doesNotMatch(sw, /CACHE_VERSION = 'v77'/);
});

test('responsive shell uses a compact laptop rail and adaptive desktop sidebar', () => {
  assert.match(foundation, /min-width: 1024px\) and \(max-width: 1279px/);
  assert.match(foundation, /--app-sidebar-compact/);
  assert.match(foundation, /--app-sidebar-wide/);
  assert.match(foundation, /--app-sidebar-premium/);
  assert.match(readFileSync(new URL('../src/styles/dashboard-shell.css', import.meta.url), 'utf8'), /@media \(min-width: 1600px\)/);
});

test('reward wallet is opened from normal sidebar and mobile navigation actions', () => {
  assert.match(foundation, /\.reward-wallet-trigger\s*\{\s*display:\s*none\s*!important/);
  assert.match(shell, /sidebar-rewards-button/);
  assert.match(shell, /mobile-dock-wallet/);
  assert.match(shell, /florivow:open-reward-wallet/);
});

test('foundation enforces readable labels, limited blur, and visible scroll cues', () => {
  assert.match(foundation, /--app-text-xs:\s*\.6875rem/);
  assert.match(foundation, /Blur is reserved for the sticky header and actual dialogs/);
  assert.match(foundation, /\.garden-window-panel[\s\S]*scrollbar-width:\s*thin\s*!important/);
  assert.match(foundation, /\.lumora-card[\s\S]*backdrop-filter:\s*none\s*!important/);
});
