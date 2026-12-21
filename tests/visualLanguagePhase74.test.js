import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = relative => readFile(new URL(`../${relative}`, import.meta.url), 'utf8');

test('Phase 74 loads one final brand layer in public and authenticated surfaces', async () => {
  const [landing, landingManifest, manifest, css] = await Promise.all([
    read('src/components/LandingPage.jsx'),
    read('src/styles/landing.css'),
    read('src/styles/authenticated.css'),
    read('src/styles/brand-consistency.css'),
  ]);

  assert.match(landing, /styles\/landing\.css/);
  assert.ok(landingManifest.indexOf('brand-consistency.css') > landingManifest.indexOf('landing-phase45-2-scroll-performance.css'));
  assert.match(manifest, /reward-wallet\.css';\s*@import '\.\/brand-consistency\.css';/);
  assert.match(css, /Phase 74 — One Florivow visual language/);
  assert.match(css, /--bloom-forest-950:/);
  assert.match(css, /--bloom-ivory:/);
  assert.match(css, /--bloom-radius-card:/);
  assert.match(css, /\.lumora-landing[\s\S]*\.app-shell-lumora/);
});

test('brand, resources, tabs and mobile navigation expose consistent semantic hooks', async () => {
  const [logo, shell, ui, css] = await Promise.all([
    read('src/components/landing/LogoMark.jsx'),
    read('src/components/dashboard/DashboardShell.jsx'),
    read('src/components/DashboardUI.jsx'),
    read('src/styles/brand-consistency.css'),
  ]);

  assert.match(logo, /import \{ Sprout \}/);
  assert.match(shell, /Grow one day at a time/);
  assert.match(shell, /data-page=\{getPrimaryPage\(page\)\}/);
  assert.match(shell, /data-nav=\{id\}/);
  assert.match(ui, /data-resource=\{resourceKey\}/);
  assert.match(ui, /data-space=\{item\.id\}/);
  assert.match(css, /resource-chip\[data-resource="petals"\]/);
  assert.match(css, /resource-chip\[data-resource="water"\]/);
  assert.match(css, /resource-chip\[data-resource="seeds"\]/);
  assert.match(css, /mobile-dock-link\.is-active/);
});
