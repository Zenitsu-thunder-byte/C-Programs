import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('release 1.65.3 does not brand the dark profile goal as a generic light surface', async () => {
  const brand = await read('src/styles/brand-consistency.css');
  assert.doesNotMatch(brand, /progress-level-panel,\s*\.profile-goal,/);
});

test('profile hero goal owns a dark translucent surface with readable text', async () => {
  const css = await read('src/styles/workspace-final.css');
  assert.match(css, /\.profile-hero-status \.profile-goal\s*\{[\s\S]*?background:\s*linear-gradient/);
  assert.match(css, /\.profile-hero-status \.profile-goal small\s*\{[\s\S]*?rgba\(244, 255, 236, \.72\)/);
  assert.match(css, /\.profile-hero-status \.profile-goal strong\s*\{[\s\S]*?color:\s*#f8fff3/);
});

test('locked achievements remain readable instead of fading the whole card', async () => {
  const css = await read('src/styles/workspace-final.css');
  assert.match(css, /\.profile-achievement-grid article\.is-locked\s*\{[\s\S]*?opacity:\s*1;/);
  assert.match(css, /\.profile-achievement-grid article\.is-locked b\s*\{[\s\S]*?color:\s*#536253/);
  assert.match(css, /\.profile-achievement-grid article\.is-locked small\s*\{[\s\S]*?color:\s*#7a8379/);
});

test('release 1.65.3 package metadata identifies the profile contrast repair', async () => {
  const pkg = JSON.parse(await read('package.json'));
  const [major, minor] = pkg.version.split('.').map(Number);
  assert.equal(major, 1);
  assert.ok(minor >= 65);
});
