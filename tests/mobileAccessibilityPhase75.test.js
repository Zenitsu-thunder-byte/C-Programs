import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { DEFAULT_PROFILE_PREFS, normalizeProfilePrefs } from '../src/profileSettings.js';

const read = relative => readFile(new URL(`../${relative}`, import.meta.url), 'utf8');

test('Phase 75 persists readable display preferences safely', () => {
  assert.equal(DEFAULT_PROFILE_PREFS.highContrast, false);
  assert.equal(DEFAULT_PROFILE_PREFS.comfortableText, false);
  assert.equal(DEFAULT_PROFILE_PREFS.reducedTransparency, false);

  const prefs = normalizeProfilePrefs({
    highContrast: true,
    comfortableText: true,
    reducedTransparency: true,
  });
  assert.equal(prefs.highContrast, true);
  assert.equal(prefs.comfortableText, true);
  assert.equal(prefs.reducedTransparency, true);
});

test('authenticated and public surfaces load the final accessibility layer', async () => {
  const [landing, landingManifest, manifest, css] = await Promise.all([
    read('src/components/LandingPage.jsx'),
    read('src/styles/landing.css'),
    read('src/styles/authenticated.css'),
    read('src/styles/phase75-accessibility.css'),
  ]);

  assert.match(landing, /styles\/landing\.css/);
  assert.ok(landingManifest.indexOf('phase75-accessibility.css') > landingManifest.indexOf('brand-consistency.css'));
  assert.match(manifest, /brand-consistency\.css';\s*@import '\.\/phase75-accessibility\.css';/);
  assert.match(css, /min-height: 44px/);
  assert.match(css, /data-high-contrast/);
  assert.match(css, /data-comfortable-text/);
  assert.match(css, /data-reduced-transparency/);
  assert.match(css, /forced-colors: active/);
});

test('dashboard route changes announce and focus the active workspace', async () => {
  const shell = await read('src/components/dashboard/DashboardShell.jsx');
  assert.match(shell, /className="route-announcer" role="status" aria-live="polite"/);
  assert.match(shell, /workspaceRef\.current\?\.focus\(\{ preventScroll: true \}\)/);
  assert.match(shell, /aria-label=\{`\$\{pageLabel\} workspace`\}/);
  assert.match(shell, /role="progressbar"[\s\S]*aria-valuenow=\{vitality\}/);
  assert.match(shell, /isConstrainedDashboardDevice/);
});

test('reduced-motion visitors are not forced to preload the landing film', async () => {
  const hero = await read('src/components/landing/GrowthHero.jsx');
  assert.match(hero, /policy\.mode === 'poster' \|\| reduceMotion/);
  assert.doesNotMatch(hero, /if \(reduceMotion\) \{\s*promotePreload\(\)/);
});
