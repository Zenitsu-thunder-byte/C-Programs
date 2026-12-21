import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { DEFAULT_GARDEN_GAME_STATE, normalizeGardenGameState } from '../src/gardenGame.js';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('Phase 70 persists a safe guided-tour state with garden progress', () => {
  assert.equal(DEFAULT_GARDEN_GAME_STATE.tutorial.step, 'select-plot');
  assert.equal(DEFAULT_GARDEN_GAME_STATE.tutorial.completed, false);

  const normalized = normalizeGardenGameState({
    tutorial: {
      completed: true,
      dismissed: false,
      step: 'water',
      plotId: 3.9,
      harvestCoachPending: true,
    },
  });

  assert.deepEqual(normalized.tutorial, {
    completed: true,
    dismissed: false,
    step: 'water',
    plotId: 3,
    harvestCoachPending: true,
  });
  assert.equal(normalizeGardenGameState({ tutorial: { step: 'unknown', plotId: -2 } }).tutorial.step, 'select-plot');
  assert.equal(normalizeGardenGameState({ tutorial: { step: 'place-seed', plotId: 2 } }).tutorial.step, 'choose-seed');
});

test('the first-time tour teaches the real garden loop instead of opening a long instruction screen', async () => {
  const garden = await read('src/components/EnhancedPages.jsx');

  for (const step of ['select-plot', 'choose-seed', 'earn-water', 'water', 'complete', 'harvest']) {
    assert.match(garden, new RegExp(`['"]?${step}['"]?`));
  }
  assert.doesNotMatch(garden, /'place-seed':/);
  assert.match(garden, /className=\{`garden-guided-tour is-\$\{activeTutorialStep\}`\}/);
  assert.match(garden, /data-tutorial-target=\{isTutorialPlotTarget \? activeTutorialStep/);
  assert.match(garden, /data-tutorial-target=\{isTutorialSeedOption \? 'seed-option'/);
  assert.match(garden, /data-tutorial-target=\{coreTutorialActive[\s\S]*'water-action'/);
  assert.match(garden, /Go to Today[\s\S]*onNavigate\?\.\('today'\)/);
  assert.match(garden, /Skip tour/);
  assert.match(garden, /Start the guided garden tour/);
});

test('watering completes the core tour and ripe produce triggers a later harvest coach', async () => {
  const garden = await read('src/components/EnhancedPages.jsx');

  assert.match(garden, /updateGardenTutorial\(\{ step: 'complete' \}\)/);
  assert.match(garden, /harvestCoachPending: true/);
  assert.match(garden, /const harvestCoachActive = Boolean/);
  assert.match(garden, /Your first harvest is ready/);
  assert.match(garden, /Harvest lesson complete/);
  assert.match(garden, /data-tutorial-target=\{harvestCoachActive[\s\S]*'collect-action'/);
});

test('guided controls are responsive and respect reduced-motion preferences', async () => {
  const [manifest, css] = await Promise.all([
    read('src/styles/authenticated.css'),
    read('src/styles/garden/garden-tutorial.css'),
  ]);

  assert.match(manifest, /garden\/garden-tutorial\.css/);
  assert.match(css, /Phase 70 — guided first-time garden tour/);
  assert.match(css, /\.garden-guided-tour/);
  assert.match(css, /\.bush-plot\.is-tutorial-target::after/);
  assert.match(css, /@media \(max-width: 760px\)/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
});
