import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import test from 'node:test';
import { selectGrowthVideoPolicy } from '../src/components/landing/growthVideoPolicy.js';

const dashboardMotion = await readFile(new URL('../src/styles/dashboard-motion.css', import.meta.url), 'utf8');
const heroSource = await readFile(new URL('../src/components/landing/GrowthHero.jsx', import.meta.url), 'utf8');
const landingData = await readFile(new URL('../src/components/landing/landingData.js', import.meta.url), 'utf8');

test('scrub-optimized films stay within the quality-preserving transfer budget', async () => {
  const desktop = await stat(new URL('../public/florivow-growth-story-desktop.mp4', import.meta.url));
  const mobile = await stat(new URL('../public/florivow-growth-story-mobile.mp4', import.meta.url));
  assert.ok(desktop.size < 24_000_000, `desktop film is ${desktop.size} bytes`);
  assert.ok(mobile.size < 12_000_000, `mobile film is ${mobile.size} bytes`);
});

test('growth film keeps native wheel input and only seeks to the latest scroll frame', () => {
  assert.match(heroSource, /data-lenis-prevent=\{!reduceMotion \? '' : undefined\}/);
  assert.match(heroSource, /pendingSeekTime = nextTime/);
  assert.match(heroSource, /mode === 'desktop' \? 84 : 42/);
  assert.doesNotMatch(heroSource, /renderedProgress \+ difference \* response/);
  assert.match(heroSource, /trackObserver\?\.observe\(track\)/);
  assert.match(heroSource, /lumora-growth-in-view/);
  assert.match(heroSource, /if \(stillMoving\) frame = window\.requestAnimationFrame\(render\)/);
  assert.match(heroSource, /getComputedStyle\(reveal\)\.display === 'none'/);
});

test('growth story keeps six milestones across the new 30-second hero sequence', () => {
  assert.match(landingData, /STAGE_LABELS = \['Seed', 'Roots', 'Sprout', 'Tree', 'Bloom', 'Harvest'\]/);
  assert.match(landingData, /SCENE_STARTS = \[0, 5, 10, 15, 20, 25\]/);
  assert.match(landingData, /STORY_PLAYBACK_END = 29\.96/);
});

test('lower-core devices receive the lightweight film and skip pointer compositing', () => {
  const policy = selectGrowthVideoPolicy({
    viewportWidth: 1440,
    effectiveType: '4g',
    deviceMemory: 8,
    hardwareConcurrency: 4,
  });
  assert.equal(policy.mode, 'mobile');
  assert.match(heroSource, /fullVisualMode = initialVideoPolicyRef\.current\.mode === 'desktop'/);
});

test('dashboard route reveals use transform and opacity without animated blur', () => {
  assert.doesNotMatch(dashboardMotion, /filter:\s*blur\(/);
  assert.match(dashboardMotion, /will-change:\s*opacity, translate, scale/);
});
