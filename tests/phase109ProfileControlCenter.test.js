import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('Garden achievement definitions are shared by Garden and Profile', async () => {
  const [game, garden, profile] = await Promise.all([
    read('src/gardenGame.js'),
    read('src/components/EnhancedPages.jsx'),
    read('src/components/ProgressProfilePages.jsx'),
  ]);
  assert.match(game, /export const GARDEN_ACHIEVEMENTS/);
  assert.match(garden, /GARDEN_ACHIEVEMENTS/);
  assert.match(profile, /GARDEN_ACHIEVEMENTS/);
  assert.doesNotMatch(garden, /const GARDEN_ACHIEVEMENTS =/);
});

test('Profile receives canonical Garden state and renders factual progression', async () => {
  const [app, profile] = await Promise.all([
    read('src/AuthenticatedApp.jsx'),
    read('src/components/ProgressProfilePages.jsx'),
  ]);
  assert.match(app, /EnhancedProfilePage[^;]+gardenGame=\{gardenGame\}/);
  assert.match(profile, /normalizeGardenGameState\(gardenGame\)/);
  assert.match(profile, /gardenLevelProgress\.current\.title/);
  assert.match(profile, /gardenState\.totalWaterings/);
  assert.match(profile, /gardenState\.discoveredSeedIds\.length/);
});

test('Profile section tiles expose complete descriptions and keyboard navigation', async () => {
  const profile = await read('src/components/ProgressProfilePages.jsx');
  assert.match(profile, /role="tablist"/);
  assert.match(profile, /role="tab"/);
  assert.match(profile, /aria-selected=\{activeTab === tab\.id\}/);
  assert.match(profile, /ArrowRight/);
  assert.match(profile, /ArrowLeft/);
  assert.match(profile, /event\.key === 'Home'/);
  assert.match(profile, /event\.key === 'End'/);
  assert.match(profile, /Data & Privacy[^\n]+Backups, privacy, and deletion controls/);
});

test('Profile control center has responsive tiles, touch targets, focus, and reduced motion', async () => {
  const css = await read('src/styles/workspace-final.css');
  assert.match(css, /Release 1\.58 — Profile control center/);
  assert.match(css, /\.profile-tabs\s*\{[^}]*grid-template-columns:\s*repeat\(4/s);
  assert.match(css, /\.profile-achievement-grid/);
  assert.match(css, /min-height:\s*2\.75rem/);
  assert.match(css, /@media \(max-width: 520px\)/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /:focus-visible/);
});
