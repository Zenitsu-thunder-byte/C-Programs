import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/styles/auth.css', import.meta.url), 'utf8');
const authModal = readFileSync(new URL('../src/components/landing/AuthModal.jsx', import.meta.url), 'utf8');

test('mobile authentication remains a floating clear-glass card with restrained blur', () => {
  const mobile = css.slice(css.indexOf('@media (max-width: 700px)'));
  assert.match(mobile, /width:\s*min\(520px, calc\(100vw - 20px\)\)/);
  assert.match(mobile, /max-height:\s*calc\(100dvh - 20px\)/);
  assert.match(mobile, /border-radius:\s*27px/);
  assert.match(mobile, /backdrop-filter:\s*blur\(8px\) saturate\(112%\)/);
  assert.doesNotMatch(mobile, /blur\((?:2[0-9]|3[0-9])px\)/);
});

test('mobile outer gutter closes auth while taps inside the card are preserved', () => {
  assert.match(authModal, /className=\{`lumora-auth-overlay[\s\S]*?onClick=\{requestClose\}/);
  assert.match(authModal, /className=\{`lumora-auth-shell[\s\S]*?onClick=\{event => event\.stopPropagation\(\)\}/);
});
