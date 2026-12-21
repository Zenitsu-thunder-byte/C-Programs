import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const manifest = fs.readFileSync('src/styles/authenticated.css', 'utf8');
const shell = fs.readFileSync('src/components/dashboard/DashboardShell.jsx', 'utf8');
const today = fs.readFileSync('src/components/TodayDashboard.jsx', 'utf8');
const commerce = fs.readFileSync('src/components/GardenCommercePages.jsx', 'utf8');
const fitness = fs.readFileSync('src/components/FitnessSync.jsx', 'utf8');
const css = fs.readFileSync('src/styles/authenticated-foundation.css', 'utf8');
const foundation = fs.readFileSync('src/styles/authenticated-foundation.css', 'utf8');

test('phase 85 remains the final legacy layer inside the consolidated foundation', () => {
  assert.match(manifest, /authenticated-foundation\.css/);
  assert.ok(foundation.indexOf('Phase 85 — Cross-page polish') > foundation.indexOf('Phase 84 — Right panel reference'));
});

test('desktop sidebar stays in normal shell flow and retains botanical content', () => {
  assert.doesNotMatch(css, /\.lumora-sidebar\s*\{[\s\S]{0,600}position:\s*fixed\s*!important/);
  assert.match(css, /Sidebar layout now stays in normal flex flow/);
  assert.match(shell, /sidebar-botanical-decor/);
});

test('floating wallet does not cover desktop pages', () => {
  assert.match(css, /@media \(min-width: 1024px\)[\s\S]*\.reward-wallet-trigger\s*\{\s*display:\s*none\s*!important/);
});

test('major pages expose specific hooks and Today has structured focus typography', () => {
  assert.match(today, /today-focus-emoji/);
  assert.match(commerce, /harvest-page lumora-page-grid/);
  assert.match(fitness, /fitness-page lumora-page-grid/);
  assert.match(css, /\.seed-bank-overview/);
  assert.match(css, /\.progress-weekly-reflection/);
});
