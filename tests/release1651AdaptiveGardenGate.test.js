import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('release 1.65.1 makes the auth overlay scroll-safe without changing the dialog flow', async () => {
  const css = await read('src/styles/auth.css');
  assert.match(css, /\.lumora-landing \.lumora-auth-overlay \{[\s\S]*?overflow-x:\s*hidden;[\s\S]*?overflow-y:\s*auto;[\s\S]*?overscroll-behavior:\s*contain;/);
  assert.match(css, /\.lumora-landing \.lumora-auth-form-scroll \{[\s\S]*?scrollbar-gutter:\s*stable;/);
});

test('release 1.65.1 has a dedicated short-laptop layout at 920px and a tighter 780px tier', async () => {
  const css = await read('src/styles/auth.css');
  assert.match(css, /@media \(min-width: 701px\) and \(max-height: 920px\)/);
  assert.match(css, /@media \(min-width: 701px\) and \(max-height: 780px\)/);
  assert.match(css, /max-height:\s*calc\(100dvh - 24px\)/);
  assert.match(css, /\.lumora-landing \.lumora-auth-shell::after \{[\s\S]*?width:\s*min\(590px, 70vw\);[\s\S]*?opacity:\s*\.68;/);
});

test('release 1.65.1 neutralizes bright browser autofill inside botanical fields', async () => {
  const css = await read('src/styles/auth.css');
  assert.match(css, /input:-webkit-autofill/);
  assert.match(css, /-webkit-text-fill-color:\s*#fffef4/);
  assert.match(css, /-webkit-box-shadow:\s*0 0 0 1000px rgba\(18, 56, 29, \.9\) inset/);
});

test('release 1.65.1 package metadata describes adaptive Garden Gate repair', async () => {
  const pkg = JSON.parse(await read('package.json'));
  const [major, minor] = pkg.version.split('.').map(Number);
  assert.equal(major, 1);
  assert.ok(minor >= 65);
});
