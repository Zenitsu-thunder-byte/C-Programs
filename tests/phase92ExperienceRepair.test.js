import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('Phase 92 loads the final garden and landing repair layers', async () => {
  const manifest = await read('src/styles/authenticated.css');
  const landingPage = await read('src/components/LandingPage.jsx');
  const landingManifest = await read('src/styles/landing.css');
  const bridge = await read('src/styles/garden/garden-refinements.css');
  assert.match(manifest, /garden\/garden-refinements\.css/);
  assert.ok(bridge.indexOf('Source: garden/garden-clean-polish.css') < bridge.indexOf('Source: garden/garden-interaction-repair.css'));
  assert.match(landingPage, /styles\/landing\.css/);
  assert.ok(landingManifest.indexOf('landing-phase92-smooth-motion.css') > landingManifest.indexOf('typography-system.css'));
});

test('Today preview uses catalog artwork instead of stored emoji fruit', async () => {
  const today = await read('src/components/TodayDashboard.jsx');
  assert.match(today, /getSeedById\(plot\.plant\?\.id\)/);
  assert.match(today, /<SeedArtwork seed=\{plant\} variant="game" className="today-garden-preview-artwork"/);
  assert.doesNotMatch(today, /plot\.plant\?\.emoji \|\| plot\.plant\?\.plantEmoji/);
});

test('landing smooth scroll is adaptive and avoids animated blur', async () => {
  const hook = await read('src/hooks/useLandingExperience.js');
  const css = await read('src/styles/landing-phase92-smooth-motion.css');
  assert.match(hook, /import Lenis from 'lenis'/);
  assert.match(hook, /prefersNativeLandingScroll/);
  assert.match(hook, /smoothWheel: true/);
  assert.match(css, /filter: none !important/);
  assert.match(css, /prefers-reduced-motion: reduce/);
});

test('garden height follows its routed workspace when the demo banner is present', async () => {
  const css = await read('src/styles/garden/garden-refinements.css');
  assert.match(css, /dashboard-route-stage \.garden-one-screen-page/);
  assert.match(css, /dashboard-route-stage \.garden-window[\s\S]*height: 100%/);
  assert.match(css, /max-width: 1023px[\s\S]*height: calc\(100dvh - 4\.75rem\)/);
  assert.match(css, /max-width: 720px[\s\S]*height: calc\(100dvh - 13rem\)/);
});
