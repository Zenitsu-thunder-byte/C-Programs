import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = file => readFile(new URL(`../${file}`, import.meta.url), 'utf8');

test('authenticated workspace uses one ordered stylesheet manifest', async () => {
  const [app, manifest] = await Promise.all([
    read('src/AuthenticatedApp.jsx'),
    read('src/styles/authenticated.css'),
  ]);
  const directImports = app.match(/import\s+['"]\.\/styles\/[^'"]+\.css['"]/g) || [];
  const sourceImports = [...manifest.matchAll(/@import\s+['"]([^'"]+)['"]/g)].map(match => match[1]);

  assert.deepEqual(directImports, ["import './styles/authenticated.css'"]);
  assert.equal(sourceImports.length, 28);
  assert.equal(new Set(sourceImports).size, sourceImports.length);
  assert.ok(sourceImports.indexOf('./workspace-components.css') < sourceImports.indexOf('./garden/garden-refinements.css'));
  assert.ok(sourceImports.indexOf('./garden/garden-refinements.css') < sourceImports.indexOf('./authenticated-refinements.css'));
  assert.ok(sourceImports.indexOf('./authenticated-refinements.css') < sourceImports.indexOf('./collection-book.css'));
  assert.ok(sourceImports.indexOf('./collection-book.css') < sourceImports.indexOf('./workspace-final.css'));
  assert.doesNotMatch(manifest, /phase88-page-simplification\.css|phase105-tile-workspace-redesign\.css/);
  assert.equal(sourceImports.at(-1), './release-159-mobile-accessibility.css');
});

test('specialized Harvest metrics no longer style every generic card', async () => {
  const [garden, foundation] = await Promise.all([
    read('src/styles/dashboard-garden-fitness.css'),
    read('src/styles/authenticated-foundation.css'),
  ]);
  assert.doesNotMatch(garden, /\.harvest-summary-grid\s*>\s*\.lumora-card/);
  assert.doesNotMatch(foundation, /\.harvest-summary-grid\s*>\s*\.lumora-card/);
  assert.match(garden, /\.harvest-summary-grid\s*>\s*\.workspace-metric-card/);
});

test('CSS debt is protected by an explicit project gate', async () => {
  const [packageJson, audit, guide] = await Promise.all([
    read('package.json'),
    read('scripts/css-budget.mjs'),
    read('docs/CSS-ARCHITECTURE.md'),
  ]);
  assert.match(packageJson, /"css:audit":\s*"node scripts\/css-budget\.mjs"/);
  assert.match(packageJson, /node scripts\/project-audit\.mjs && node scripts\/css-budget\.mjs/);
  assert.match(audit, /importantDeclarations:\s*1100/);
  assert.match(guide, /authenticated\.css/);
});
