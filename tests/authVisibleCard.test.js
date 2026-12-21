import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const cssUrl = new URL('../src/styles/auth.css', import.meta.url);

test('final auth layout keeps form pane in normal flow so the glass card cannot collapse', async () => {
  const css = await readFile(cssUrl, 'utf8');
  const phase65 = css.slice(css.lastIndexOf('Phase 65 — Visible-card layout repair'));

  assert.match(phase65, /\.lumora-landing \.lumora-auth-form-pane\s*\{[\s\S]*?position:\s*relative;/);
  assert.match(phase65, /\.lumora-landing \.lumora-auth-form-pane\s*\{[\s\S]*?inset:\s*auto;/);
  assert.match(phase65, /\.lumora-landing \.lumora-auth-form-scroll\s*\{[\s\S]*?height:\s*auto;/);
});
