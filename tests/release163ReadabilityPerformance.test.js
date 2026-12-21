import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

const root = new URL('../', import.meta.url);
const refinements = readFileSync(new URL('../src/styles/authenticated-refinements.css', import.meta.url), 'utf8');
const accessibility = readFileSync(new URL('../src/styles/release-159-mobile-accessibility.css', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

test('release 1.63 removes legacy Garden micro-type and installs a final 12px readability guard', () => {
  assert.ok(Number(pkg.version.split('.')[1]) >= 63);
  assert.doesNotMatch(refinements, /bush-plot-info b \{[^}]*font-size:\s*7px\s*!important/);
  assert.doesNotMatch(refinements, /bush-info-state \{[^}]*font-size:\s*5\.5px\s*!important/);
  assert.doesNotMatch(refinements, /bush-empty-touch b \{[^}]*font-size:\s*7px\s*!important/);
  assert.match(accessibility, /Release 1\.63 — final readable-type guard/);
  assert.match(accessibility, /font-size:\s*\.75rem\s*!important/);
  assert.match(accessibility, /today-dashboard \.today-mission-tags span/);
  assert.match(accessibility, /habits-page-shell \.habit-manager-schedule b/);
  assert.match(accessibility, /profile-page \.profile-time-setting input/);
});

test('release 1.63 preserves source films but removes unused hero media from production public assets', () => {
  assert.equal(existsSync(new URL('../public/hero-clips/', import.meta.url)), false);
  assert.equal(existsSync(new URL('../media-sources/hero-clips/florivow-hero-01-seed-awakening.mp4', import.meta.url)), true);
  assert.equal(existsSync(new URL('../media-sources/hero-clips/florivow-hero-02-sprout-emerging.mp4', import.meta.url)), true);
  assert.equal(existsSync(new URL('../media-sources/hero-clips/florivow-hero-03-garden-blooming.mp4', import.meta.url)), true);
  assert.doesNotMatch(sw, /growth-scroll-poster\.jpg/);
});
