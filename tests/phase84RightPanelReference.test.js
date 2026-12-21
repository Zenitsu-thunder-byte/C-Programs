import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const manifest = readFileSync(new URL('../src/styles/authenticated.css', import.meta.url), 'utf8');
const garden = readFileSync(new URL('../src/components/EnhancedPages.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/styles/authenticated-foundation.css', import.meta.url), 'utf8');
const foundation = readFileSync(new URL('../src/styles/authenticated-foundation.css', import.meta.url), 'utf8');

test('phase 84 remains after phase 83 inside the consolidated foundation', () => {
  assert.match(manifest, /authenticated-foundation\.css/);
  const phase83 = foundation.indexOf('Phase 83 — Garden visual refinement');
  const phase84 = foundation.indexOf('Phase 84 — Right panel reference');
  assert.ok(phase83 >= 0 && phase84 > phase83);
});

test('right panel keeps only status and next unlock after resource duplication is removed', () => {
  assert.match(garden, /garden-panel-card is-status/);
  assert.match(garden, /garden-unlock-card/);
  assert.doesNotMatch(garden, /garden-rewards-card/);
  assert.match(garden, /data-resource="basket"/);
});

test('right panel keeps compact spacing without repeating the HUD resources', () => {
  assert.match(css, /\.garden-window-panel\s*\{[\s\S]*grid-template-rows:/);
  assert.match(css, /\.garden-panel-card\.is-status\s*\{[\s\S]*min-height:/);
});
