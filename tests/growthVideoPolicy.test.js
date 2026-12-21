import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { selectGrowthVideoPolicy } from '../src/components/landing/growthVideoPolicy.js';

const heroSource = fs.readFileSync(new URL('../src/components/landing/GrowthHero.jsx', import.meta.url), 'utf8');

test('data saver and very slow networks remain poster-only by default', () => {
  assert.equal(selectGrowthVideoPolicy({ viewportWidth: 1440, saveData: true }).mode, 'poster');
  assert.equal(selectGrowthVideoPolicy({ viewportWidth: 1440, effectiveType: '2g' }).mode, 'poster');
  assert.equal(selectGrowthVideoPolicy({ viewportWidth: 1440, deviceMemory: 2 }).mode, 'poster');
});

test('compact and constrained devices receive the 720p mobile film', () => {
  const compact = selectGrowthVideoPolicy({ viewportWidth: 800, effectiveType: '4g', deviceMemory: 8 });
  const constrained = selectGrowthVideoPolicy({ viewportWidth: 1440, effectiveType: '3g', deviceMemory: 8 });
  assert.equal(compact.mode, 'mobile');
  assert.match(compact.source, /mobile\.mp4$/);
  assert.equal(constrained.mode, 'mobile');
});

test('large capable displays receive the optimized desktop film', () => {
  const policy = selectGrowthVideoPolicy({ viewportWidth: 1440, effectiveType: '4g', deviceMemory: 8 });
  assert.equal(policy.mode, 'desktop');
  assert.match(policy.source, /desktop\.mp4$/);
  assert.equal(policy.preload, 'metadata');
});

test('the hero uses metadata preload and provides a poster-only opt-in', () => {
  assert.match(heroSource, /preload=\{videoSource \? "metadata" : "none"\}/);
  assert.match(heroSource, /Still image — data saver/);
  assert.match(heroSource, /Load motion/);
  assert.doesNotMatch(heroSource, /preload=\{videoSource \? "auto"/);
});
