import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const manifest = readFileSync(new URL('../src/styles/authenticated.css', import.meta.url), 'utf8');
const garden = readFileSync(new URL('../src/components/EnhancedPages.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/styles/garden/garden-refinements.css', import.meta.url), 'utf8');
const bridge = readFileSync(new URL('../src/styles/garden/garden-refinements.css', import.meta.url), 'utf8');

test('Phase 91 clean layer remains after motion polish inside the Garden bridge', () => {
  assert.match(manifest, /garden\/garden-refinements\.css/);
  assert.ok(bridge.indexOf('Source: garden/garden-motion-polish.css') < bridge.indexOf('Source: garden/garden-clean-polish.css'));
});

test('Garden navigation moves into normal layout with one live status summary', () => {
  assert.match(css, /\.garden-window-section-tabs\s*\{[\s\S]*grid-column:\s*1 \/ -1/);
  assert.ok(garden.indexOf('garden-window-section-tabs') < garden.indexOf('garden-window-body is-streamlined'));
  assert.match(garden, /className="garden-live-summary"/);
  assert.match(garden, /const growingPlots/);
  assert.match(garden, /const openPlots/);
  assert.doesNotMatch(garden, /Florivow Meadow <ChevronDown/);
});

test('Plot motion is staggered once and responsive polish preserves small screens', () => {
  assert.match(garden, /plots\.map\(\(plot, plotIndex\)/);
  assert.match(garden, /delay: Math\.min\(plotIndex, 7\) \* \.035/);
  assert.match(css, /@media \(max-width: 560px\)/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
});
