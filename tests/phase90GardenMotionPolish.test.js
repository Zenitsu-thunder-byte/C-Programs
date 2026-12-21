import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
const manifest = readFileSync(new URL('../src/styles/authenticated.css', import.meta.url), 'utf8');
const garden = readFileSync(new URL('../src/components/EnhancedPages.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/styles/garden/garden-refinements.css', import.meta.url), 'utf8');
const bridge = readFileSync(new URL('../src/styles/garden/garden-refinements.css', import.meta.url), 'utf8');
test('Phase 90 motion polish remains after the responsive rebuild inside the Garden bridge', () => {
  assert.match(manifest, /garden\/garden-refinements\.css/);
  assert.ok(bridge.indexOf('Source: garden/garden-responsive-rebuild.css') < bridge.indexOf('Source: garden/garden-motion-polish.css'));
});
test('Garden interaction state drives watering and harvesting feedback', () => {
  assert.match(garden, /splashes\.length \? 'is-watering'/);
  assert.match(garden, /pickups\.length \? 'is-collecting'/);
  assert.match(garden, /<motion\.div[\s\S]*className=\{`bush-context-dock/);
});
test('Motion remains touch-safe and respects both reduced-motion controls', () => {
  assert.match(css, /@media \(hover: none\), \(pointer: coarse\)/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /html\[data-reduced-motion="true"\]/);
});
