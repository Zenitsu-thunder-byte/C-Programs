import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('Phase 105 workspace rules are preserved inside the consolidated final bridge', async () => {
  const [manifest, bridge] = await Promise.all([
    read('src/styles/authenticated.css'),
    read('src/styles/workspace-final.css'),
  ]);
  assert.match(manifest, /workspace-final\.css/);
  assert.doesNotMatch(manifest, /phase105-tile-workspace-redesign\.css/);
  assert.ok(bridge.indexOf('Source: release-150-polish.css') < bridge.indexOf('Source: phase105-tile-workspace-redesign.css'));
});

test('Today shows all missions by default and expands complete mission details inline', async () => {
  const today = await read('src/components/TodayDashboard.jsx');
  assert.match(today, /useState\(true\)/);
  assert.match(today, /expandedMissionId/);
  assert.match(today, /Full mission/);
  assert.match(today, /Start mission/);
  assert.match(today, /today-mission-detail/);
});

test('Habits use tiles and expose the complete selected-habit description', async () => {
  const [habits, css] = await Promise.all([
    read('src/components/HabitsPage.jsx'),
    read('src/styles/workspace-final.css'),
  ]);
  assert.match(habits, /Full description/);
  assert.match(css, /\.habit-manager-list\s*\{[\s\S]*repeat\(auto-fit, minmax\(15rem, 1fr\)\)/);
  assert.match(css, /\.habit-manager-row\.habit-list-card\.is-open\s*\{[\s\S]*grid-column:\s*1\s*\/\s*-1/);
});

test('Garden matches the approved premium meadow workspace without sacrificing interaction', async () => {
  const [garden, stageArtwork, css, rewardsCss] = await Promise.all([
    read('src/components/EnhancedPages.jsx'),
    read('src/assets/garden/stages/index.js'),
    read('src/styles/workspace-final.css'),
    read('src/styles/reward-wallet.css'),
  ]);
  assert.match(garden, /Needs water/);
  assert.match(garden, /getGardenStageArtwork/);
  assert.match(garden, /premium-plot-artwork-shell/);
  assert.match(garden, /stageIndex=\{stage\.index\}/);
  assert.match(stageArtwork, /GARDEN_STAGE_ARTWORK/);
  assert.match(stageArtwork, /strawberry:\s*\{\s*seed:\s*strawberrySeed,\s*young:\s*strawberryYoung,\s*mature:\s*strawberryMature/);
  assert.match(stageArtwork, /'golden-lotus':\s*\{\s*seed:\s*goldenLotusSeed,\s*young:\s*goldenLotusYoung,\s*mature:\s*goldenLotusMature/);
  assert.match(stageArtwork, /if \(stageIndex <= 0\) return artwork\.seed/);
  assert.match(stageArtwork, /if \(stageIndex <= 2\) return artwork\.young/);
  assert.match(garden, /premium-plot-state/);
  assert.match(css, /Release 1\.52 — approved premium meadow direction/);
  assert.match(css, /\.garden-window\s*\{[\s\S]*grid-template-rows:\s*auto auto minmax\(0, 1fr\)/);
  assert.match(css, /\.garden-window-panel\s*\{\s*display:\s*none\s*!important/);
  assert.match(css, /\.bush-garden-scene\s*\{[\s\S]*grid-row:\s*1/);
  assert.match(css, /\.bush-plot-grid\s*\{[\s\S]*repeat\(4, minmax\(0, 1fr\)\)/);
  assert.match(garden, /className=\{`bush-context-dock/);
  assert.doesNotMatch(garden, /className="garden-action-dock"/);
  assert.match(garden, /garden-window \$\{activeTutorialStep \? 'has-guided-tour' : ''\} \$\{selectedPlot \? 'has-selected-plot' : ''\}/);
  assert.doesNotMatch(garden, /className=\{`bush-patch-action-menu/);
  assert.match(css, /Release 1\.53\.1 — final Garden viewport guard/);
  assert.match(css, /body\.garden-one-screen-active \.garden-window-body\.is-streamlined\s*\{[\s\S]*grid-row:\s*3\s*!important/);
  assert.match(css, /body\.garden-one-screen-active \.garden-window-body\.is-streamlined > \.garden-window-panel\s*\{[\s\S]*display:\s*none\s*!important/);
  assert.match(css, /body\.garden-one-screen-active \.garden-window-body\.is-streamlined > \.bush-garden-scene\s*\{[\s\S]*grid-row:\s*1\s*!important/);
  assert.match(css, /Release 1\.54 — expert Garden tile field/);
  assert.match(css, /body\.garden-one-screen-active \.garden-window\s*\{[\s\S]*grid-template-rows:\s*auto auto minmax\(0, 1fr\) auto\s*!important/);
  assert.match(css, /body\.garden-one-screen-active \.garden-action-dock\s*\{[\s\S]*display:\s*grid\s*!important/);
  assert.match(css, /body\.garden-one-screen-active \.bush-plot-grid\s*\{[\s\S]*grid-template-rows:\s*repeat\(2, minmax\(0, 1fr\)\)\s*!important/);
  assert.match(css, /Release 1\.54\.1 — selected-plot action visibility guard/);
  assert.match(css, /body\.garden-one-screen-active \.garden-window\.has-selected-plot \.garden-action-dock\s*\{[\s\S]*position:\s*absolute\s*!important[\s\S]*visibility:\s*visible\s*!important/);
  assert.match(css, /body\.garden-one-screen-active \.garden-window\.has-selected-plot \.bush-plot-grid\s*\{[\s\S]*bottom:\s*5\.8rem\s*!important/);
  assert.match(css, /Release 1\.54\.2 — plot-anchored action dock/);
  assert.match(css, /\.bush-context-dock\s*\{[\s\S]*position:\s*absolute[\s\S]*right:\s*\.5rem[\s\S]*left:\s*\.5rem/);
  assert.match(css, /\.bush-plot\.is-selected\s*\{[\s\S]*z-index:\s*70\s*!important/);
  assert.match(css, /\.bush-context-dock button\s*\{[\s\S]*min-width:\s*44px[\s\S]*min-height:\s*44px/);
  assert.match(css, /backdrop-filter:\s*blur\(10px\) saturate\(\.92\)/);
  assert.match(css, /\.bush-plot\s*\{[\s\S]*background:\s*transparent\s*!important/);
  assert.match(css, /min-width:\s*44px;[\s\S]*min-height:\s*44px/);
  assert.match(rewardsCss, /\.lumora-sidebar:not\(\.is-collapsed\) \+ \.lumora-workspace \.reward-coach-toast/);
});
