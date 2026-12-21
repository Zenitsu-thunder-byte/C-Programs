import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const manifest = readFileSync(new URL('../src/styles/authenticated.css', import.meta.url), 'utf8');
const garden = readFileSync(new URL('../src/components/EnhancedPages.jsx', import.meta.url), 'utf8');
const css = readFileSync(new URL('../src/styles/garden/garden-refinements.css', import.meta.url), 'utf8');
const finalCss = readFileSync(new URL('../src/styles/workspace-final.css', import.meta.url), 'utf8');

test('Phase 89 rebuild is preserved in the Garden-owned refinement bridge', () => {
  const workspace = manifest.indexOf('workspace-components.css');
  const refinements = manifest.indexOf('garden/garden-refinements.css');
  assert.ok(workspace >= 0 && refinements > workspace);
});

test('Garden uses one action dock and removes clipped and duplicated controls', () => {
  assert.match(garden, /className=\{`bush-context-dock/);
  assert.doesNotMatch(garden, /className="garden-action-dock"/);
  assert.doesNotMatch(garden, /className="bush-action-popover"/);
  assert.doesNotMatch(garden, /className="garden-window-rail"/);
  assert.doesNotMatch(garden, /garden-rewards-card/);
});

test('Garden rebuild anchors the current dock to its plot and moves notices away from it', () => {
  assert.match(finalCss, /\.bush-context-dock\s*\{[\s\S]*position:\s*absolute/);
  assert.match(finalCss, /\.bush-context-dock button\s*\{[\s\S]*min-height:\s*44px/);
  assert.match(css, /\.garden-toast\s*\{[\s\S]*top:\s*1\.25rem/);
  assert.match(css, /@media \(max-width: 1279px\)[\s\S]*\.garden-window-panel[\s\S]*display:\s*none/);
});
