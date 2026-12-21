import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const sourceRoot = path.join(root, 'src');
const failures = [];
const notes = [];

function walk(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const fullPath = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(fullPath) : [fullPath];
  });
}

function relative(file) {
  return path.relative(root, file).replaceAll(path.sep, '/');
}

function fail(message) {
  failures.push(message);
}

function resolveLocalImport(importer, specifier) {
  const base = path.resolve(path.dirname(importer), specifier);
  const candidates = [
    base,
    `${base}.js`,
    `${base}.jsx`,
    `${base}.mjs`,
    `${base}.css`,
    `${base}.json`,
    `${base}.webp`,
    `${base}.png`,
    `${base}.jpg`,
    `${base}.jpeg`,
    path.join(base, 'index.js'),
    path.join(base, 'index.jsx'),
    path.join(base, 'index.mjs'),
  ];
  return candidates.find(candidate => fs.existsSync(candidate));
}

const sourceFiles = walk(sourceRoot);
const backendRoots = ['server', 'scripts']
  .map(directory => path.join(root, directory))
  .filter(directory => fs.existsSync(directory));
const backendFiles = backendRoots.flatMap(walk);
const scriptFiles = [
  ...sourceFiles.filter(file => /\.(?:js|jsx)$/.test(file)),
  ...backendFiles.filter(file => file.endsWith('.mjs')),
];
const cssFiles = sourceFiles.filter(file => file.endsWith('.css'));

for (const file of scriptFiles) {
  const content = fs.readFileSync(file, 'utf8');
  const importPattern = /(?:from\s*|import\s*\()\s*['"](\.[^'"]+)['"]/g;
  for (const match of content.matchAll(importPattern)) {
    if (!resolveLocalImport(file, match[1])) {
      fail(`${relative(file)} has an unresolved import: ${match[1]}`);
    }
  }

  if (file.endsWith('.jsx')) {
    for (const match of content.matchAll(/<button\b[\s\S]*?>/g)) {
      if (!/\btype\s*=/.test(match[0])) {
        const line = content.slice(0, match.index).split('\n').length;
        fail(`${relative(file)}:${line} contains a button without an explicit type.`);
      }
    }
  }

  if (file.endsWith('.mjs') && path.basename(file) !== 'project-audit.mjs') {
    const syntax = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
    if (syntax.status !== 0) {
      fail(`${relative(file)} failed Node syntax validation: ${syntax.stderr.trim()}`);
    }
  }
}

for (const file of cssFiles) {
  const content = fs.readFileSync(file, 'utf8');
  const opening = (content.match(/{/g) || []).length;
  const closing = (content.match(/}/g) || []).length;
  if (opening !== closing) fail(`${relative(file)} has unbalanced CSS braces (${opening} opening, ${closing} closing).`);
}

const publicDirectory = path.join(root, 'public');
if (fs.existsSync(publicDirectory)) {
  for (const file of walk(publicDirectory)) {
    const stat = fs.statSync(file);
    const extension = path.extname(file).toLowerCase();
    if (!['.mp4', '.webm'].includes(extension) && stat.size > 1_500_000) {
      fail(`${relative(file)} is an oversized non-video asset (${(stat.size / 1024 / 1024).toFixed(2)} MB).`);
    }
  }
}

const packageJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
for (const script of ['dev', 'dev:server', 'build', 'test', 'audit', 'check']) {
  if (!packageJson.scripts?.[script]) fail(`package.json is missing the ${script} script.`);
}

const requiredFiles = [
  'src/components/AppErrorBoundary.jsx',
  'src/timerLogic.js',
  'tests/auth.test.js',
  'tests/timerLogic.test.js',
  'tests/fitnessValidation.test.js',
  'tests/storageScope.test.js',
  'tests/progress.test.js',
  'tests/backendApi.test.js',
  'src/components/DataSafetyBanner.jsx',
  'src/cloudApi.js',
  'src/cloudAuth.js',
  'src/cloudGarden.js',
  'src/cloudSync.js',
  'server/app.mjs',
  'server/database.mjs',
  'server/security.mjs',
  'server/validation.mjs',
  'public/manifest.webmanifest',
  'public/sw.js',
  'docs/CLOUD-BACKEND-CONTRACT.md',
  'PHASE45-SECURE-CLOUD-BACKEND.md',
  'capacitor.config.json',
  'src/native/nativeRuntime.js',
  'src/styles/native-shell.css',
  'scripts/android-bootstrap.mjs',
  'scripts/native-release-check.mjs',
  'assets/logo.svg',
  'public-app/manifest.webmanifest',
  'docs/ANDROID-RELEASE-CANDIDATE.md',
];
for (const file of requiredFiles) {
  if (!fs.existsSync(path.join(root, file))) fail(`Required reliability file is missing: ${file}`);
}

const manifestPath = path.join(root, 'public/manifest.webmanifest');
if (fs.existsSync(manifestPath)) {
  try {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    if (!manifest.name || !manifest.start_url || !Array.isArray(manifest.icons) || !manifest.icons.length) {
      fail('public/manifest.webmanifest is missing required PWA metadata.');
    }
    for (const icon of manifest.icons || []) {
      const iconPath = path.join(root, 'public', String(icon.src || '').replace(/^\//, ''));
      if (!fs.existsSync(iconPath)) fail(`PWA icon is missing: ${icon.src}`);
    }
  } catch {
    fail('public/manifest.webmanifest is not valid JSON.');
  }
}

const serviceWorkerPath = path.join(root, 'public/sw.js');
if (fs.existsSync(serviceWorkerPath)) {
  const serviceWorker = fs.readFileSync(serviceWorkerPath, 'utf8');
  const appShellMatch = serviceWorker.match(/const APP_SHELL = \[([\s\S]*?)\];/);
  if (appShellMatch && /\.(?:mp4|webm)(?:['"]|$)/i.test(appShellMatch[1])) {
    fail('public/sw.js must not pre-cache the large landing videos.');
  }
  if (!serviceWorker.includes("url.pathname.startsWith('/api/')")) {
    fail('public/sw.js must bypass authenticated API requests.');
  }
}

notes.push(`${scriptFiles.length} JavaScript/JSX/MJS files checked`);
notes.push(`${cssFiles.length} CSS files checked`);
notes.push(`${sourceFiles.length + backendFiles.length} source and backend files checked for local import integrity`);

if (failures.length) {
  console.error('\nFlorivow project audit failed:\n');
  failures.forEach(message => console.error(`  ✗ ${message}`));
  process.exitCode = 1;
} else {
  console.log('\nFlorivow project audit passed.');
  notes.forEach(message => console.log(`  ✓ ${message}`));
  console.log('  ✓ Every JSX button has an explicit type');
  console.log('  ✓ Server modules pass Node syntax validation');
  console.log('  ✓ No oversized non-video public assets found');
}
