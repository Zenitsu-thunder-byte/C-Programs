import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const authCss = await readFile(new URL('../src/styles/auth.css', import.meta.url), 'utf8');
const authModal = await readFile(new URL('../src/components/landing/AuthModal.jsx', import.meta.url), 'utf8');

test('Phase 71 consolidates authentication into one maintainable stylesheet', () => {
  const lineCount = authCss.split(/\r?\n/).length;
  assert.ok(lineCount < 1000, `expected under 1000 lines, received ${lineCount}`);
  assert.match(authCss, /Phase 71 consolidated glass system/);
  assert.doesNotMatch(authCss, /Phase 61 — Mobile glass authentication/);
  assert.doesNotMatch(authCss, /Phase 64 — Expert clear-glass/);
});

test('the consolidated card keeps visible labels, normal-flow layout and the demo action', () => {
  assert.match(authCss, /\.lumora-landing \.lumora-auth-field > span:first-child\s*\{[^}]*display:\s*block !important;/s);
  assert.match(authCss, /\.lumora-landing \.lumora-auth-form-pane\s*\{[^}]*position:\s*relative;[^}]*inset:\s*auto;/s);
  assert.match(authCss, /\.lumora-landing \.lumora-auth-explore\s*\{[^}]*display:\s*grid !important;/s);
});

test('local session options contain one demo property', () => {
  const finishSession = authModal.match(/const finishSession = \(account, options = \{\}\) => \{([\s\S]*?)\n  \};/);
  assert.ok(finishSession, 'finishSession should exist');
  assert.equal((finishSession[1].match(/demo:/g) || []).length, 1);
});
