import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import process from 'node:process';

const task = process.argv[2];
const allowed = new Set(['assembleDebug', 'bundleRelease']);
if (!allowed.has(task)) {
  console.error('Usage: node scripts/android-gradle.mjs assembleDebug|bundleRelease');
  process.exit(1);
}

const root = process.cwd();
const androidRoot = path.join(root, 'android');
const wrapper = path.join(androidRoot, process.platform === 'win32' ? 'gradlew.bat' : 'gradlew');
if (!existsSync(wrapper)) {
  console.error('Android project is not generated yet. Run "npm install" then "npm run android:bootstrap".');
  process.exit(1);
}

const result = spawnSync(wrapper, [task], {
  cwd: androidRoot,
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env: process.env,
});
process.exit(result.status ?? 1);
