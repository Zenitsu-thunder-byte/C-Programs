import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const androidRoot = path.join(root, 'android');
const capCli = path.join(root, 'node_modules', '@capacitor', 'cli', 'bin', 'capacitor');
const requiredPackages = [
  ['@capacitor/core', path.join(root, 'node_modules', '@capacitor', 'core', 'package.json')],
  ['@capacitor/cli', path.join(root, 'node_modules', '@capacitor', 'cli', 'package.json')],
  ['@capacitor/android', path.join(root, 'node_modules', '@capacitor', 'android', 'package.json')],
  ['@capacitor/app', path.join(root, 'node_modules', '@capacitor', 'app', 'package.json')],
  ['@capacitor/browser', path.join(root, 'node_modules', '@capacitor', 'browser', 'package.json')],
  ['@capacitor/splash-screen', path.join(root, 'node_modules', '@capacitor', 'splash-screen', 'package.json')],
];

function fail(message) {
  console.error(`\nFlorivow Android bootstrap stopped: ${message}\n`);
  process.exit(1);
}

for (const [name, file] of requiredPackages) {
  if (!existsSync(file)) fail(`${name} is not installed. Run "npm install" first.`);
}

function runNode(file, args = []) {
  const result = spawnSync(process.execPath, [file, ...args], {
    cwd: root,
    stdio: 'inherit',
    env: process.env,
  });
  if (result.status !== 0) process.exit(result.status || 1);
}

function runCap(args) {
  if (!existsSync(capCli)) fail('Capacitor CLI entry is missing after npm install.');
  runNode(capCli, args);
}

function patchCustomUrlScheme() {
  const stringsPath = path.join(androidRoot, 'app', 'src', 'main', 'res', 'values', 'strings.xml');
  if (existsSync(stringsPath)) {
    const source = readFileSync(stringsPath, 'utf8');
    let next = source;
    if (/<string name="custom_url_scheme">[^<]*<\/string>/.test(next)) {
      next = next.replace(/<string name="custom_url_scheme">[^<]*<\/string>/, '<string name="custom_url_scheme">florivow</string>');
    } else {
      next = next.replace('</resources>', '    <string name="custom_url_scheme">florivow</string>\n</resources>');
    }
    if (next !== source) writeFileSync(stringsPath, next);
  }

  const manifestPath = path.join(androidRoot, 'app', 'src', 'main', 'AndroidManifest.xml');
  if (!existsSync(manifestPath)) return;
  const manifest = readFileSync(manifestPath, 'utf8');
  if (manifest.includes('android:scheme="@string/custom_url_scheme"')) return;
  const deepLinkFilter = `
            <intent-filter>
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="@string/custom_url_scheme" />
            </intent-filter>`;
  const nextManifest = manifest.replace('</activity>', `${deepLinkFilter}\n        </activity>`);
  if (nextManifest === manifest) fail('Could not locate the Android activity while registering Florivow deep links.');
  writeFileSync(manifestPath, nextManifest);
}

function patchNativeReleaseIdentity() {
  const variables = path.join(androidRoot, 'variables.gradle');
  if (existsSync(variables)) {
    const text = readFileSync(variables, 'utf8');
    if (!/targetSdkVersion\s*=\s*36\b/.test(text)) {
      console.warn('Warning: generated Capacitor Android project is not targeting SDK 36. Run npm install again and ensure Capacitor 8.x is installed.');
    }
  }
}

console.log('\nFlorivow Android bootstrap');
console.log('  package: com.florivow.app');
console.log('  web bundle: dist-app');
console.log('  custom URL scheme: florivow://');

runNode(path.join(root, 'node_modules', 'vite', 'bin', 'vite.js'), ['build', '--mode', 'app']);

if (!existsSync(androidRoot)) {
  console.log('\nCreating the native Android project...');
  runCap(['add', 'android']);
} else {
  console.log('\nAndroid project already exists; keeping native edits and syncing it.');
}

runCap(['sync', 'android']);
patchCustomUrlScheme();
patchNativeReleaseIdentity();

console.log('\nAndroid shell is ready.');
console.log('Next:');
console.log('  npm run android:assets     # generate launcher + splash assets');
console.log('  npm run android:open       # open Android Studio');
console.log('  npm run android:run        # run on an emulator/device');
console.log('  npm run android:doctor     # verify Android tooling');
