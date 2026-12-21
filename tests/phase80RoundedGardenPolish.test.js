import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/styles/authenticated-foundation.css', import.meta.url), 'utf8');
const manifest = readFileSync(new URL('../src/styles/authenticated.css', import.meta.url), 'utf8');
const foundation = readFileSync(new URL('../src/styles/authenticated-foundation.css', import.meta.url), 'utf8');
const commerce = readFileSync(new URL('../src/components/GardenCommercePages.jsx', import.meta.url), 'utf8');

test('phase 80 styles remain after phase 79 inside the consolidated foundation', () => {
  assert.match(manifest, /authenticated-foundation\.css/);
  const oldIndex = foundation.indexOf('Phase 79 — Premium workspace');
  const newIndex = foundation.indexOf('Phase 80 — Rounded garden polish');
  assert.ok(oldIndex >= 0 && newIndex > oldIndex);
});

test('garden receives visibly rounded frame and scene', () => {
  assert.match(css, /--p80-radius-window:\s*2\.15rem/);
  assert.match(css, /\.garden-window\s*\{[\s\S]*overflow:\s*hidden;[\s\S]*border-radius:\s*var\(--p80-radius-window\)/);
  assert.match(css, /\.bush-garden-scene\s*\{[\s\S]*border-radius:\s*var\(--p80-radius-scene\)/);
});

test('seed cards use an inset artwork panel and facts table', () => {
  assert.match(css, /\.seed-bank-card\s*\{[\s\S]*border-radius:\s*1\.8rem/);
  assert.match(css, /\.seed-bank-visual\s*\{[\s\S]*border-radius:\s*1\.35rem/);
  assert.match(css, /\.seed-bank-facts\s*\{[\s\S]*grid-template-columns:\s*repeat\(3/);
});

test('seed bank route avoids the overlapping floating wallet', () => {
  assert.match(commerce, /classList\.add\('seed-bank-active'\)/);
  assert.match(css, /body\.seed-bank-active \.reward-wallet-trigger\s*\{\s*display:\s*none;/);
});
