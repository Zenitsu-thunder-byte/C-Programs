import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('Progress receives canonical Garden state and renders its XP journey', async () => {
  const [app, page] = await Promise.all([
    read('src/AuthenticatedApp.jsx'),
    read('src/components/ProgressProfilePages.jsx'),
  ]);
  assert.match(app, /EnhancedProgressPage[\s\S]*gardenGame=\{gardenGame\}/);
  assert.match(page, /normalizeGardenGameState\(gardenGame\)/);
  assert.match(page, /getGardenLevelProgress\(gardenState\.xp\)/);
  assert.match(page, /Garden XP journey/);
  assert.match(page, /gardenState\.totalWaterings/);
  assert.match(page, /gardenState\.totalCollected/);
  assert.match(page, /GARDEN_LEVELS\.map/);
});

test('Progress calculates factual all-time personal records', async () => {
  const page = await read('src/components/ProgressProfilePages.jsx');
  assert.match(page, /const personalRecords=useMemo/);
  assert.match(page, /Most active day/);
  assert.match(page, /Longest habit streak/);
  assert.match(page, /Longest focus/);
  assert.match(page, /Longest verified distance/);
  assert.match(page, /getHabitCompletionDates\(habit\)\.length/);
});

test('Charts and heatmap expose useful non-visual context', async () => {
  const page = await read('src/components/ProgressProfilePages.jsx');
  assert.match(page, /progress-heatmap-legend/);
  assert.match(page, /Quiet/);
  assert.match(page, /Full day/);
  assert.match(page, /className="sr-only"/);
  assert.match(page, /completed action/);
  assert.match(page, /const latest=\[\.\.\.currentSeries\]\.reverse\(\)\.find/);
});

test('Progress depth layout keeps touch targets and mobile adaptations', async () => {
  const css = await read('src/styles/workspace-final.css');
  assert.match(css, /Release 1\.57 — Progress depth and personal records/);
  assert.match(css, /\.progress-range-control button,[\s\S]*min-height:\s*44px\s*!important/);
  assert.match(css, /\.progress-depth-grid\s*\{[\s\S]*grid-template-columns:/);
  assert.match(css, /\.progress-heatmap-cell\s*\{[\s\S]*min-height:\s*2\.5rem/);
  assert.match(css, /@media \(max-width:\s*760px\)[\s\S]*\.progress-level-path/);
  assert.match(css, /prefers-reduced-motion:\s*reduce[\s\S]*\.progress-heatmap-cell/);
});
