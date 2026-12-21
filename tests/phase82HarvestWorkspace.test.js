import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const manifest = readFileSync(new URL('../src/styles/authenticated.css', import.meta.url), 'utf8');
const dashboardUi = readFileSync(new URL('../src/components/DashboardUI.jsx', import.meta.url), 'utf8');
const garden = readFileSync(new URL('../src/components/EnhancedPages.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/styles/authenticated-foundation.css', import.meta.url), 'utf8');
const foundation = readFileSync(new URL('../src/styles/authenticated-foundation.css', import.meta.url), 'utf8');

test('phase 82 visual layer remains after typography in the consolidated foundation', () => {
  assert.match(manifest, /authenticated-foundation\.css/);
  const typography = foundation.indexOf('Typography system');
  const phase82 = foundation.indexOf('Phase 82 — Harvest workspace');
  assert.ok(typography >= 0 && phase82 > typography);
});

test('compact garden navigation keeps Harvest visible', () => {
  assert.match(dashboardUi, /const visibleLinks = links;/);
  assert.doesNotMatch(dashboardUi, /filter\(item => item\.id !== 'harvest'\)/);
  assert.match(dashboardUi, /label: 'My Garden'[\s\S]*label: 'Seed Bank'[\s\S]*label: 'Harvest'/);
  assert.match(css, /grid-template-columns:\s*repeat\(3,minmax\(0,1fr\)\)/);
});

test('garden exposes direct Harvest entry points without duplicating a summary card', () => {
  assert.match(garden, /<small>harvest<\/small>/);
  assert.match(garden, /GardenEcosystemTabs active="garden"/);
  assert.match(garden, /data-resource="basket"/);
  assert.match(garden, /onNavigate\?\.\('harvest'\)/);
  assert.doesNotMatch(garden, /garden-rewards-card/);
});

test('garden avoids overlapping wallet control and improves panel clipping', () => {
  assert.match(css, /body\.garden-one-screen-active \.reward-wallet-trigger\s*\{\s*display:\s*none/);
  assert.match(css, /\.garden-window\s*\{[\s\S]*overflow:\s*hidden/);
  assert.match(css, /\.garden-unlock-head b\s*\{[\s\S]*text-overflow:\s*ellipsis/);
  assert.match(css, /\.garden-harvest-card/);
});
