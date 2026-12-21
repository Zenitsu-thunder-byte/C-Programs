import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const landingPage = fs.readFileSync(new URL('../src/components/LandingPage.jsx', import.meta.url), 'utf8');

test('landing moves directly from the growth hero into the product demo', () => {
  assert.match(landingPage, /<GrowthHero[\s\S]*?<LandingSections/);
  assert.doesNotMatch(landingPage, /CinematicScrollStory|landing-cinematic-story/);
});
