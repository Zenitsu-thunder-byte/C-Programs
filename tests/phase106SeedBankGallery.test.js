import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('Seed Bank offers complete collectible discovery controls', async () => {
  const source = await read('src/components/GardenCommercePages.jsx');
  assert.match(source, /SEED_CATEGORY_FILTERS/);
  assert.match(source, /label:'Fruits'/);
  assert.match(source, /label:'Vegetables'/);
  assert.match(source, /label:'Flowers'/);
  assert.match(source, /label:'Herbs'/);
  assert.match(source, /label:'Rare\+'/);
  assert.match(source, /seed-bank-discovery/);
  assert.match(source, /Clear filters/);
});

test('Every seed card exposes the main growth and purchase decisions', async () => {
  const source = await read('src/components/GardenCommercePages.jsx');
  assert.match(source, /getSeedCycleXp/);
  assert.match(source, /getSeedDifficulty/);
  assert.match(source, /Growth/);
  assert.match(source, /Yield \{seed\.yield\}/);
  assert.match(source, /Cycle XP/);
  assert.match(source, /Buy another/);
  assert.match(source, /seed-bank-owned-badge/);
});

test('Seed Bank gallery is responsive, accessible, and paint-efficient', async () => {
  const css = await read('src/styles/workspace-final.css');
  assert.match(css, /Release 1\.55 — Seed Bank collectible gallery/);
  assert.match(css, /\.seed-bank-discovery\s*\{[\s\S]*position:\s*sticky\s*!important/);
  assert.match(css, /\.seed-bank-grid\s*\{[\s\S]*repeat\(auto-fit, minmax\(17rem, 1fr\)\)/);
  assert.match(css, /\.seed-bank-card\s*\{[\s\S]*content-visibility:\s*auto/);
  assert.match(css, /\.seed-bank-actions button\s*\{[\s\S]*min-height:\s*44px\s*!important/);
  assert.match(css, /prefers-reduced-motion:\s*reduce/);
});

test('Garden plot-anchored actions remain the canonical interaction model', async () => {
  const [garden, css] = await Promise.all([
    read('src/components/EnhancedPages.jsx'),
    read('src/styles/workspace-final.css'),
  ]);
  assert.match(garden, /className=\{`bush-context-dock/);
  assert.match(css, /Release 1\.54\.2 — plot-anchored action dock/);
  assert.match(css, /\.bush-context-dock button\s*\{[\s\S]*min-height:\s*44px/);
});
