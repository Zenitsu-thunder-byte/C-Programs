import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const gardenStylePaths = [
  'src/styles/garden/garden-artwork.css',
  'src/styles/garden/garden-layout.css',
  'src/styles/garden/garden-growth.css',
  'src/styles/garden/garden-locked-plots.css',
  'src/styles/garden/garden-theme.css',
  'src/styles/garden/garden-sidebar.css',
  'src/styles/garden/garden-actions.css',
  'src/styles/garden/garden-ambience.css',
  'src/styles/garden/garden-responsive.css',
  'src/styles/garden/garden-tutorial.css',
  'src/styles/garden/garden-refinements.css',
  'src/styles/authenticated-refinements.css',
  'src/styles/workspace-final.css',
];
const readGardenStyles = async () => (await Promise.all(gardenStylePaths.map(read))).join('\n');

test('single-screen bush garden locks document scrolling while active', async () => {
  const garden = await read('src/components/EnhancedPages.jsx');
  const css = await readGardenStyles();
  assert.match(garden, /garden-one-screen-active/);
  assert.match(garden, /className="garden-game-page garden-one-screen-page"/);
  assert.match(css, /body\.garden-one-screen-active[\s\S]*overflow:\s*hidden/);
  assert.match(css, /\.garden-window[\s\S]*height:\s*calc\(100dvh - 24px\)/);
});

test('selected patches expose planting and watering in a plot-anchored contextual dock', async () => {
  const garden = await read('src/components/EnhancedPages.jsx');
  assert.match(garden, /className="bush-empty-touch"[\s\S]*setSelectedPlotId\(plot\.id\)/);
  assert.match(garden, /className=\{`bush-context-dock/);
  assert.match(garden, /setSeedPickerPlot\(plot\.id\)/);
  assert.doesNotMatch(garden, /className=\{`bush-patch-action-menu/);
  assert.match(garden, /<span>Plant seed<\/span>/);
  assert.doesNotMatch(garden, /className="bush-action-popover"/);
  assert.match(garden, /className=\{`is-water bush-water-button[\s\S]*onClick=\{\(\) => water\(plot\.id\)\}/);
  assert.match(garden, /Pick an available seed and Florivow plants it in that patch immediately/);
});

test('ripe produce appears on bushes and can be collected individually or together', async () => {
  const garden = await read('src/components/EnhancedPages.jsx');
  assert.match(garden, /className="bush-fruit-layer"/);
  assert.match(garden, /className=\{`bush-fruit-button/);
  assert.match(garden, /onClick=\{\(\) => collectOne\(plot\.id, index\)\}/);
  assert.match(garden, /className=\{`is-collect bush-collect-button[\s\S]*harvestAllFromPlot\(plot\.id\)/);
});

test('consistent garden tabs and harvest entry remain available', async () => {
  const app = await read('src/AuthenticatedApp.jsx');
  const garden = await read('src/components/EnhancedPages.jsx');
  assert.match(app, /EnhancedGardenPage[^;]+onNavigate=\{navigateToPage\}/s);
  assert.match(garden, /GardenEcosystemTabs active="garden"/);
  assert.match(garden, /data-resource="basket"[\s\S]*onNavigate\?\.\('harvest'\)/);
});

test('plants visibly progress from seed to ripe harvest with stage feedback', async () => {
  const garden = await read('src/components/EnhancedPages.jsx');
  const css = await readGardenStyles();
  assert.match(garden, /Seed planted[\s\S]*Tiny sprout[\s\S]*Growing bush[\s\S]*Flowering[\s\S]*Ripe harvest/);
  assert.match(garden, /className="bush-seed-stage"/);
  assert.match(garden, /className="bush-sprout-stage"/);
  assert.match(garden, /className="bush-bloom-layer"/);
  assert.match(garden, /className="bush-ready-sparkles"/);
  assert.match(garden, /className=\{`bush-growth-status is-\$\{stage\.tone\}`\}/);
  assert.match(garden, /className="bush-stage-steps"/);
  assert.match(css, /\.bush-plot\.is-thirsty \.bush-soil/);
  assert.match(css, /@keyframes bush-ready-bounce/);
  assert.match(css, /@keyframes bush-ready-sparkle/);
});

test('locked plots preview future plants behind storybook garden scenery', async () => {
  const garden = await read('src/components/EnhancedPages.jsx');
  const css = await readGardenStyles();
  assert.match(garden, /LOCKED_PLOT_PREVIEWS/);
  assert.match(garden, /className="bush-locked-silhouette"/);
  assert.match(garden, /className="bush-locked-fence"/);
  assert.match(garden, /className="bush-locked-vines"/);
  assert.match(garden, /className="bush-locked-stones"/);
  assert.match(garden, /className="bush-locked-sign"/);
  assert.match(css, /PHASE 36 — STORYBOOK LOCKED GARDEN PATCHES/);
  assert.match(css, /@keyframes bush-locked-mist/);
});

test('fresh meadow palette reduces brown chrome and exposes rarity colours', async () => {
  const garden = await read('src/components/EnhancedPages.jsx');
  const css = await readGardenStyles();
  const seedBankCss = await read('src/styles/dashboard-garden-fitness.css');
  assert.match(garden, /data-resource="water"/);
  assert.match(garden, /data-rarity=\{plant \? rarityTone : undefined\}/);
  assert.match(garden, /className=\{`is-water bush-water-button/);
  assert.match(css, /PHASE 37 — FRESH MEADOW PALETTE/);
  assert.match(css, /data-rarity="common"[\s\S]*#3b82f6/);
  assert.match(css, /data-rarity="uncommon"[\s\S]*#24a148/);
  assert.match(css, /data-rarity="rare"[\s\S]*#7c3aed/);
  assert.match(css, /data-rarity="epic"[\s\S]*#f08a24/);
  assert.match(seedBankCss, /data-rarity="epic"[\s\S]*#f08a24/);
});

test('garden sidebar collapses onboarding help after first planting and previews the next unlock', async () => {
  const garden = await read('src/components/EnhancedPages.jsx');
  const css = await readGardenStyles();
  assert.match(garden, /const gardenGuideVisible = \(!coreTutorialActive && plantedPlots === 0\) \|\| isGardenGuideOpen/);
  assert.match(garden, /className=\{`garden-guide-toggle/);
  assert.match(garden, /aria-controls="garden-how-to-play"/);
  assert.match(garden, /className="garden-unlock-art"><SeedArtwork seed=\{nextUnlockSeed\}/);
  assert.match(garden, /className="garden-unlock-progress"/);
  assert.match(garden, /\{levelProgress\.remaining\} XP to go/);
  assert.match(css, /PHASE 38 — SMART GARDEN SIDEBAR/);
  assert.match(css, /\.garden-guide-toggle/);
  assert.match(css, /\.garden-unlock-art/);
});


test('plot-first planting is immediate, explicit, and visibly confirmed', async () => {
  const garden = await read('src/components/EnhancedPages.jsx');
  const css = await readGardenStyles();
  assert.match(garden, /const \[selectedPlotId, setSelectedPlotId\] = useState\(null\)/);
  assert.match(garden, /const \[recentlyPlantedPlotId, setRecentlyPlantedPlotId\] = useState\(null\)/);
  assert.doesNotMatch(garden, /const quickActions =/);
  assert.doesNotMatch(garden, /pendingSeed|armSeedForPlanting|garden-seed-cursor|handleGardenPointerMove/);
  assert.match(garden, /onClick=\{\(\) => plantSeed\(seedPickerPlot, seed\)\}/);
  assert.match(garden, /Select an available species and it will be planted in this patch immediately/);
  assert.match(garden, /className="garden-picker-plant-action">Plant/);
  assert.match(garden, /className="bush-planting-confirmation"/);
  assert.match(garden, /className=\{`bush-context-dock[\s\S]*Plant seed[\s\S]*Water[\s\S]*Collect/);
  assert.doesNotMatch(garden, /className="garden-action-dock"/);
  assert.match(css, /PHASE 39 — CONTEXTUAL GARDEN ACTIONS/);
  assert.match(css, /\.bush-action-button\.is-water\.is-available/);
  assert.match(css, /\.garden-picker-plant-action/);
  assert.match(css, /\.bush-planting-confirmation/);
});

test('living meadow ambience adds lightweight motion and watering feedback', async () => {
  const garden = await read('src/components/EnhancedPages.jsx');
  const css = await readGardenStyles();
  assert.match(garden, /const \[waterSplashes, setWaterSplashes\] = useState\(\[\]\)/);
  assert.match(garden, /className="garden-ambient-life"/);
  assert.match(garden, /className="garden-butterfly butterfly-one"/);
  assert.match(garden, /className="garden-grass-tuft tuft-one"/);
  assert.match(garden, /className="bush-water-splash"/);
  assert.match(css, /PHASE 40 — LIVING MEADOW AMBIENCE/);
  assert.match(css, /@keyframes garden-cloud-drift/);
  assert.match(css, /@keyframes garden-butterfly-path-one/);
  assert.match(css, /@keyframes garden-water-drop/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)[\s\S]*\.garden-butterfly/);
});

test('garden readability keeps core controls accessible and scrolls short viewports safely', async () => {
  const css = await readGardenStyles();
  assert.match(css, /PHASE 41 — GARDEN READABILITY & RESPONSIVE SAFETY/);
  assert.match(css, /\.garden-selection-clear:focus-visible/);
  assert.match(css, /\.garden-guide-toggle,[\s\S]*min-height:\s*44px/);
  assert.match(css, /\.garden-mobile-inventory-actions button,[\s\S]*min-height:\s*44px/);
  assert.match(css, /@media \(max-height:\s*700px\)[\s\S]*overflow-y:\s*auto\s*!important/);
  assert.match(css, /@media \(max-height:\s*700px\)[\s\S]*\.garden-window[\s\S]*min-height:\s*736px/);
});


test('garden CSS is split by responsibility without loading abandoned farmstead layers', async () => {
  const manifest = await read('src/styles/authenticated.css');
  const css = await readGardenStyles();
  for (const path of gardenStylePaths) {
    const importPath = path.replace('src/styles/', './');
    assert.match(manifest, new RegExp(importPath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
  assert.doesNotMatch(manifest, /dashboard-garden-game\.css/);
  assert.doesNotMatch(css, /\.farmstead-shell|\.farmstead-world|\.garden-game-hero|\.garden-game-map/);
  assert.match(css, /Phase 28 — single-screen touch bush garden/);
  assert.match(css, /PHASE 41 — GARDEN READABILITY & RESPONSIVE SAFETY/);
});
