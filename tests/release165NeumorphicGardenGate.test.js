import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('release 1.65 keeps Florivow auth logic and adds reduced-motion-aware Garden Gate presentation', async () => {
  const modal = await read('src/components/landing/AuthModal.jsx');
  assert.match(modal, /AnimatePresence, motion, useReducedMotion/);
  assert.match(modal, /const reduceMotion = useReducedMotion\(\)/);
  assert.match(modal, /lumora-auth-garden-seal/);
  assert.match(modal, /Florivow Garden Gate/);
  assert.match(modal, /role="switch" aria-checked=\{remember\}/);
  assert.match(modal, /type="submit" disabled=\{submitting \|\| transitioning\}/);
});

test('release 1.65 uses a desktop botanical halo but keeps mobile as a conventional card', async () => {
  const css = await read('src/styles/auth.css');
  assert.match(css, /1\.65 — the neumorphic template becomes a botanical halo/);
  assert.match(css, /\.lumora-landing \.lumora-auth-shell::after\s*\{[\s\S]*?aspect-ratio:\s*1;[\s\S]*?border-radius:\s*50%;/);
  assert.match(css, /@media \(max-width: 700px\)[\s\S]*?\.lumora-landing \.lumora-auth-shell::after \{ display: none; \}/);
  assert.match(css, /\.lumora-landing \.lumora-auth-garden-seal > span/);
});

test('release 1.65 avoids micro-type and keeps the password visibility control touchable', async () => {
  const [css, loading] = await Promise.all([read('src/styles/auth.css'), read('src/styles/loading-states.css')]);
  assert.doesNotMatch(css, /font-size:\s*9px/);
  assert.match(css, /\.lumora-landing \.lumora-auth-input-wrap > button\s*\{[\s\S]*?width:\s*40px;[\s\S]*?height:\s*40px;/);
  assert.match(loading, /\.lumora-auth-loading\s*\{[\s\S]*?color:\s*#fffef4;/);
});

test('package metadata identifies the Garden Gate release', async () => {
  const pkg = JSON.parse(await read('package.json'));
  const [major, minor] = pkg.version.split('.').map(Number);
  assert.equal(major, 1);
  assert.ok(minor >= 65);
});
