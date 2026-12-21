import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const failures = [];
const notes = [];
const fail = message => failures.push(message);

function parseEnv(file) {
  if (!existsSync(file)) return {};
  return Object.fromEntries(readFileSync(file, 'utf8').split(/\r?\n/).map(line => line.trim()).filter(line => line && !line.startsWith('#') && line.includes('=')).map(line => {
    const index = line.indexOf('=');
    return [line.slice(0, index).trim(), line.slice(index + 1).trim().replace(/^['"]|['"]$/g, '')];
  }));
}


const packageFile = path.join(root, 'package.json');
if (existsSync(packageFile)) {
  const packageJson = JSON.parse(readFileSync(packageFile, 'utf8'));
  if (!packageJson.dependencies?.['@capacitor/browser']) fail('@capacitor/browser is required so native legal links open safely outside the app shell.');
}

const capFile = path.join(root, 'capacitor.config.json');
if (!existsSync(capFile)) fail('capacitor.config.json is missing.');
else {
  const cap = JSON.parse(readFileSync(capFile, 'utf8'));
  if (cap.appId !== 'com.florivow.app') fail(`Android package ID must remain com.florivow.app (found ${cap.appId || 'missing'}).`);
  if (cap.webDir !== 'dist-app') fail('Capacitor webDir must remain dist-app so the marketing site is never bundled into Android.');
  if (cap.android?.allowMixedContent !== false) fail('Android allowMixedContent must be false for release builds.');
  if (cap.plugins?.SplashScreen?.launchAutoHide !== false) fail('SplashScreen.launchAutoHide must be false so React controls the launch handoff.');
  if (cap.plugins?.SystemBars?.insetsHandling !== 'css') fail('SystemBars inset handling must remain css.');
}

const prodEnvPath = path.join(root, '.env.app.local');
const prodEnv = parseEnv(prodEnvPath);
if (!existsSync(prodEnvPath)) {
  fail('Create .env.app.local from .env.app.local.example before a store build.');
} else {
  const requiredUrls = ['VITE_API_BASE_URL', 'VITE_PUBLIC_SITE_URL', 'VITE_PRIVACY_POLICY_URL', 'VITE_ACCOUNT_DELETION_URL', 'VITE_TERMS_URL'];
  for (const key of requiredUrls) {
    const value = prodEnv[key] || '';
    if (!/^https:\/\//i.test(value)) fail(`${key} must use HTTPS in .env.app.local.`);
    if (/localhost|127\.0\.0\.1|YOUR-|example\./i.test(value)) fail(`${key} still looks like a development/placeholder URL.`);
  }
}

if (!existsSync(path.join(root, 'android'))) {
  fail('Native android/ project is not generated. Run npm install then npm run android:bootstrap.');
} else {
  const variables = path.join(root, 'android', 'variables.gradle');
  if (!existsSync(variables)) fail('android/variables.gradle is missing.');
  else if (!/targetSdkVersion\s*=\s*36\b/.test(readFileSync(variables, 'utf8'))) fail('Android targetSdkVersion must be 36 for this Capacitor 8 release candidate.');

  const strings = path.join(root, 'android', 'app', 'src', 'main', 'res', 'values', 'strings.xml');
  if (existsSync(strings) && !/<string name="custom_url_scheme">florivow<\/string>/.test(readFileSync(strings, 'utf8'))) {
    fail('Android custom URL scheme must be florivow. Re-run npm run android:bootstrap.');
  }

  const manifest = path.join(root, 'android', 'app', 'src', 'main', 'AndroidManifest.xml');
  if (existsSync(manifest) && !/android:scheme="@string\/custom_url_scheme"/.test(readFileSync(manifest, 'utf8'))) {
    fail('Android manifest is missing the Florivow deep-link intent filter. Re-run npm run android:bootstrap.');
  }
}

notes.push('package ID locked to com.florivow.app');
notes.push('native webDir isolated to dist-app');
notes.push('release API + legal URLs must be HTTPS and non-local');

if (failures.length) {
  console.error('\nFlorivow native release check is not ready:\n');
  failures.forEach(item => console.error(`  ✗ ${item}`));
  process.exitCode = 1;
} else {
  console.log('\nFlorivow native release check passed.');
  notes.forEach(item => console.log(`  ✓ ${item}`));
}
