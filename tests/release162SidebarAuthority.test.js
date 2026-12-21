import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const shellCss = readFileSync(new URL('../src/styles/dashboard-shell.css', import.meta.url), 'utf8');
const baseCss = readFileSync(new URL('../src/styles/dashboard-base.css', import.meta.url), 'utf8');
const brandCss = readFileSync(new URL('../src/styles/brand-consistency.css', import.meta.url), 'utf8');
const refinements = readFileSync(new URL('../src/styles/authenticated-refinements.css', import.meta.url), 'utf8');
const shell = readFileSync(new URL('../src/components/dashboard/DashboardShell.jsx', import.meta.url), 'utf8');

test('release 1.62 gives sidebar visuals one canonical owner', () => {
  assert.match(shellCss, /canonical sidebar owner/);
  assert.match(shellCss, /\.sidebar-nav-link\.is-active/);
  assert.match(shellCss, /\.sidebar-clock-copy b/);
  assert.match(shellCss, /\.sidebar-flower-garden__art/);
  assert.match(baseCss, /Sidebar visuals are owned by dashboard-shell\.css/);
  assert.doesNotMatch(brandCss, /\.sidebar-nav-link\.is-active/);
  assert.doesNotMatch(refinements, /\.sidebar-nav-link\s*\{/);
});

test('release 1.62 preserves readable adaptive menu behavior', () => {
  assert.match(shellCss, /color:\s*rgba\(241, 247, 236, \.72\)/);
  assert.match(shellCss, /font-size:\s*\.93rem/);
  assert.match(shellCss, /max-height:\s*800px/);
  assert.match(shellCss, /max-height:\s*720px/);
  assert.match(shell, /weekday:\s*'short'/);
  assert.match(shell, /Four quiet companions/);
});
