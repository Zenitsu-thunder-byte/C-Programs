import assert from 'node:assert/strict';
import { access, readFile } from 'node:fs/promises';
import test from 'node:test';

const authCss = await readFile(new URL('../src/styles/auth.css', import.meta.url), 'utf8');

test('authentication uses the clean cinematic garden plate', async () => {
  await access(new URL('../public/auth-garden-gate-clean.webp', import.meta.url));
  assert.match(authCss, /url\('\/auth-garden-gate-clean\.webp'\) center \/ cover no-repeat/);
  assert.doesNotMatch(authCss, /auth-garden-gate-bg\.webp/);
});

test('the pre-rendered scene replaces duplicate CSS gate scenery', () => {
  assert.match(
    authCss,
    /\.lumora-landing \.lumora-auth-trees,[\s\S]*?\.lumora-landing \.lumora-auth-foreground-leaf\s*\{\s*display:\s*none;/,
  );
  assert.match(authCss, /@keyframes lumoraReferenceGardenDrift/);
});
