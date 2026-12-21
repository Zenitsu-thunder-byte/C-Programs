import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('release 1.66 separates marketing and installed-app entry surfaces', async () => {
  const [app, mode] = await Promise.all([read('src/App.jsx'), read('src/appMode.js')]);
  assert.match(app, /import\(['"]\.\/components\/LandingPage['"]\)/);
  assert.match(app, /const loadAppWelcome = \(\) => import\(['"]\.\/components\/app\/AppWelcome['"]\)/);
  assert.match(app, /const PublicEntry = .*AppWelcome.*LandingPage/);
  assert.match(mode, /VITE_APP_MODE/);
  assert.match(mode, /Capacitor\?\.isNativePlatform/);
  assert.match(mode, /display-mode: standalone/);
  assert.match(mode, /display-mode: fullscreen/);
});

test('installed app gets a remembered three-step product welcome instead of the marketing landing page', async () => {
  const welcome = await read('src/components/app/AppWelcome.jsx');
  assert.match(welcome, /Grow what matters\./);
  assert.match(welcome, /Every action waters your world\./);
  assert.match(welcome, /Build a life that blooms\./);
  assert.match(welcome, /readAppIntroSeen/);
  assert.match(welcome, /markAppIntroSeen/);
  assert.match(welcome, /Create my garden/);
  assert.match(welcome, /I already have an account/);
  assert.match(welcome, /className="florivow-app-entry lumora-landing"/);
});

test('landing and Garden Gate styles are surface-owned and auth remains lazy', async () => {
  const [landingManifest, authModal, landing, welcome] = await Promise.all([
    read('src/styles/landing.css'),
    read('src/components/landing/AuthModal.jsx'),
    read('src/components/LandingPage.jsx'),
    read('src/components/app/AppWelcome.jsx'),
  ]);
  assert.doesNotMatch(landingManifest, /auth\.css/);
  assert.match(authModal, /import ['"]\.\.\/\.\.\/styles\/auth\.css['"]/);
  assert.match(landing, /const loadAuthModal = \(\) => import\(['"]\.\/landing\/AuthModal['"]\)/);
  assert.match(welcome, /const loadAuthModal = \(\) => import\(['"]\.\.\/landing\/AuthModal['"]\)/);
});

test('app entry has safe-area and reduced-motion protection for phone packaging', async () => {
  const [css, base] = await Promise.all([read('src/styles/app-entry.css'), read('src/styles/base.css')]);
  assert.match(css, /env\(safe-area-inset-top\)/);
  assert.match(css, /env\(safe-area-inset-bottom\)/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /min-height:\s*100dvh/);
  assert.match(base, /data-florivow-surface='app'/);
  assert.match(base, /overscroll-behavior-y:\s*none/);
});

test('release 1.66 metadata and release note identify release-candidate app separation', async () => {
  const pkg = JSON.parse(await read('package.json'));
  assert.match(pkg.version, /^1\.66\./);
  assert.match(pkg.description, /(release-candidate|Android-native|Android shell)/i);
  assert.equal(pkg.scripts['dev:app'], 'node scripts/dev.mjs --mode app');
  assert.equal(pkg.scripts['build:app'], 'vite build --mode app');
  const appEnv = await read('.env.app');
  assert.match(appEnv, /VITE_APP_MODE=app/);
  assert.equal(existsSync(new URL('../RELEASE-1.66.0-RELEASE-CANDIDATE-APP-SURFACE.md', import.meta.url)), true);
});
