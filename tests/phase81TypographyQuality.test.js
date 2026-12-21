import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';

const base = readFileSync(new URL('../src/styles/base.css', import.meta.url), 'utf8');
const typography = readFileSync(new URL('../src/styles/typography-system.css', import.meta.url), 'utf8');
const landing = readFileSync(new URL('../src/styles/landing.css', import.meta.url), 'utf8');
const manifest = readFileSync(new URL('../src/styles/authenticated.css', import.meta.url), 'utf8');
const foundation = readFileSync(new URL('../src/styles/authenticated-foundation.css', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const data = readFileSync(new URL('../src/data.js', import.meta.url), 'utf8');
const eslint = readFileSync(new URL('../eslint.config.js', import.meta.url), 'utf8');
const runTracker = readFileSync(new URL('../src/components/RunTracker.jsx', import.meta.url), 'utf8');
const hooks = readFileSync(new URL('../src/hooks.js', import.meta.url), 'utf8');
const authenticatedApp = readFileSync(new URL('../src/AuthenticatedApp.jsx', import.meta.url), 'utf8');
const vite = readFileSync(new URL('../vite.config.js', import.meta.url), 'utf8');
const gitignore = readFileSync(new URL('../.gitignore', import.meta.url), 'utf8');
const readme = readFileSync(new URL('../README.md', import.meta.url), 'utf8');
const packageJson = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));

test('Phase 81 uses one UI font and limits distinctive fonts to intentional moments', () => {
  assert.match(base, /--font-ui:\s*"Manrope"/);
  assert.match(base, /--font-display:\s*"Instrument Serif"/);
  assert.match(base, /--font-data:\s*"IBM Plex Mono"/);
  assert.match(html, /family=IBM\+Plex\+Mono[\s\S]*Instrument\+Serif[\s\S]*Manrope/);
  assert.doesNotMatch(html, /family=Inter/);
  assert.match(typography, /\.lumora-auth-heading h2[\s\S]*font-family:\s*var\(--font-display\)/);
  assert.match(typography, /\.seed-bank-title h3[\s\S]*font-family:\s*var\(--font-ui\)/);
});

test('typography remains ordered correctly in public and consolidated authenticated styles', () => {
  assert.match(manifest, /authenticated-foundation\.css/);
  assert.ok(foundation.indexOf('Typography system') > foundation.indexOf('Phase 80 — Rounded garden polish'));
  assert.ok(landing.indexOf('typography-system.css') > landing.indexOf('phase75-accessibility.css'));
});

test('garden catalog ships WebP artwork only', () => {
  assert.doesNotMatch(data, /assets\/garden\/[^'\"]+\.png/);
  assert.match(data, /assets\/garden\/strawberry\.webp/);
  const files = readdirSync(new URL('../src/assets/garden/', import.meta.url));
  assert.equal(files.filter(file => file.endsWith('.png')).length, 0);
  assert.equal(files.filter(file => file.endsWith('.webp')).length, 22);
});

test('lint, hook cleanup, caching, and sensitive local files are covered', () => {
  assert.match(eslint, /ignoreRestSiblings:\s*true/);
  assert.match(authenticatedApp, /setStoredDailyReturn,today/);
  assert.match(runTracker, /points, rejectedPoints, startedAt/);
  assert.match(hooks, /const returnFocusTarget = returnFocusRef\?\.current/);
  assert.match(vite, /'react-vendor':[\s\S]*motion:[\s\S]*icons:/);
  for (const entry of ['node_modules/', 'dist/', '.env', 'data/*.sqlite']) assert.match(gitignore, new RegExp(entry.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  for (const entry of ['.env.*', '!.env.example', 'data/*.sqlite-*', '*.log']) {
    assert.match(gitignore, new RegExp(entry.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  }
  assert.match(readme, /leaderboards, trading, shared gardens, multiplayer/);
  assert.match(readme, /server—not the browser—owns progression/);
  assert.equal(packageJson.scripts.verify, 'npm run lint && npm run test && npm run audit && npm run build');
  assert.equal(existsSync(new URL('../PHASE81-TYPOGRAPHY-CODE-QUALITY.md', import.meta.url)), true);
});
