import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const authCss = await readFile(new URL('../src/styles/auth.css', import.meta.url), 'utf8');

test('garden-gate auth explicitly overrides nested dark session text', () => {
  assert.match(
    authCss,
    /\.lumora-landing \.lumora-auth-session-copy b\s*\{[^}]*color:\s*#fffced;/s,
  );
});

test('garden-gate auth keeps tabs, divider, placeholders and button labels readable', () => {
  assert.match(authCss, /\.lumora-landing \.lumora-auth-tab-label[\s\S]*-webkit-text-fill-color:\s*currentColor;/);
  assert.match(authCss, /\.lumora-landing \.lumora-auth-explore-divider span\s*\{[^}]*color:\s*rgba\(255, 254, 241, \.86\);/s);
  assert.match(authCss, /\.lumora-landing \.lumora-auth-input-wrap input::placeholder\s*\{[^}]*-webkit-text-fill-color:/s);
  assert.match(authCss, /\.lumora-landing \.lumora-auth-demo > span\s*\{[^}]*text-shadow:/s);
});
