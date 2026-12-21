import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

const retiredStyles = [
  'src/styles/garden/garden-clean-polish.css',
  'src/styles/garden/garden-interaction-repair.css',
  'src/styles/garden/garden-motion-polish.css',
  'src/styles/garden/garden-responsive-rebuild.css',
  'src/styles/phase100-living-garden.css',
  'src/styles/phase104-expert-ux-repair.css',
  'src/styles/phase105-tile-workspace-redesign.css',
  'src/styles/phase88-page-simplification.css',
  'src/styles/phase98-catalog-patch-actions.css',
  'src/styles/phase99-premium-garden-artwork.css',
  'src/styles/release-150-polish.css',
];

test('release 1.64 removes CSS sources already consolidated into active owners', () => {
  for (const style of retiredStyles) {
    assert.equal(existsSync(new URL(`../${style}`, import.meta.url)), false, `${style} should stay retired`);
  }
});

test('release 1.64 gives the public landing cascade one manifest', async () => {
  const [landing, manifest] = await Promise.all([
    read('src/components/LandingPage.jsx'),
    read('src/styles/landing.css'),
  ]);
  assert.match(landing, /import ['"]\.\.\/styles\/landing\.css['"]/);
  assert.doesNotMatch(landing, /landing-foundation\.css|landing-reference-160\.css/);
  assert.ok(manifest.indexOf("landing-foundation.css") < manifest.indexOf("landing-reference-160.css"));
  assert.doesNotMatch(manifest, /auth\.css/);
  const authModal = await read('src/components/landing/AuthModal.jsx');
  assert.match(authModal, /import ['"]\.\.\/\.\.\/styles\/auth\.css['"]/);
});

test('release 1.64 loads authentication UI only when auth is requested', async () => {
  const landing = await read('src/components/LandingPage.jsx');
  assert.match(landing, /const loadAuthModal = \(\) => import\(['"]\.\/landing\/AuthModal['"]\)/);
  assert.match(landing, /const AuthModal = lazy\(loadAuthModal\)/);
  assert.match(landing, /<Suspense fallback=\{authMode \? <AuthModalLoading mode=\{authMode\} \/> : null\}>/);
  assert.doesNotMatch(landing, /import AuthModal from ['"]\.\/landing\/AuthModal['"]/);
});

test('auth chunk fallback is accessible and reduced-motion safe', async () => {
  const [landing, css] = await Promise.all([
    read('src/components/LandingPage.jsx'),
    read('src/styles/loading-states.css'),
  ]);
  assert.match(landing, /role="status" aria-live="polite"/);
  assert.match(css, /lumora-auth-shell--loading/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)[\s\S]*lumora-auth-loading__seed/);
});
