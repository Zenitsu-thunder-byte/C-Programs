import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const artworkSource = await readFile(new URL('../src/components/SeedArtwork.jsx', import.meta.url), 'utf8');
const commerceSource = await readFile(new URL('../src/components/GardenCommercePages.jsx', import.meta.url), 'utf8');
const gardenCss = await readFile(new URL('../src/styles/dashboard-garden-fitness.css', import.meta.url), 'utf8');

test('seed details use a dedicated full-artwork variant', () => {
  assert.match(artworkSource, /detail:\s*'h-full w-full'/);
  assert.match(commerceSource, /variant="detail" className="seed-detail-artwork"/);
  assert.doesNotMatch(commerceSource, /seed-detail-art[^\n]*variant="catalog"/);
});

test('seed detail artwork is centered and contained instead of cropped', () => {
  assert.match(artworkSource, /variant === 'detail' \? 'object-contain/);
  assert.match(gardenCss, /\.seed-detail-artwork img\s*\{[^}]*object-fit:\s*contain/s);
  assert.match(gardenCss, /\.seed-detail-artwork\s*\{[^}]*aspect-ratio:\s*1/s);
});

test('seed detail copy uses natural growth and harvest wording', () => {
  assert.match(commerceSource, /\{selectedSeed\.growthDays\} waterings/);
  assert.match(commerceSource, /formatHarvestAmount\(selectedSeed\)/);
  assert.doesNotMatch(commerceSource, /paid waterings/);
});
