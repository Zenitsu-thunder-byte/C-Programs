import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const failures = [];
const warnings = [];
const ok = [];
const fail = message => failures.push(message);
const warn = message => warnings.push(message);
const pass = message => ok.push(message);
const online = process.argv.includes('--online');

function readJson(file, label) {
  if (!existsSync(file)) { fail(`${label} is missing.`); return null; }
  try { return JSON.parse(readFileSync(file, 'utf8')); } catch { fail(`${label} is not valid JSON.`); return null; }
}
function parseEnv(file) {
  if (!existsSync(file)) return null;
  return Object.fromEntries(readFileSync(file, 'utf8').split(/\r?\n/).map(line => line.trim()).filter(line => line && !line.startsWith('#') && line.includes('=')).map(line => {
    const i = line.indexOf('=');
    return [line.slice(0, i).trim(), line.slice(i + 1).trim().replace(/^['"]|['"]$/g, '')];
  }));
}
function placeholder(value) { return !String(value || '').trim() || /YOUR-|CHANGE_ME|example\.(com|org|net)|example\//i.test(String(value)); }
function mustHttps(value, label) { if (!/^https:\/\//i.test(String(value || ''))) fail(`${label} must use HTTPS.`); }

const packageJson = readJson(path.join(root, 'package.json'), 'package.json');
const cap = readJson(path.join(root, 'capacitor.config.json'), 'capacitor.config.json');
const releasePath = path.join(root, 'release', 'release-config.local.json');
const release = readJson(releasePath, 'release/release-config.local.json');

if (packageJson?.version !== '1.66.3') warn(`Source release version is ${packageJson?.version || 'unknown'}; expected 1.66.3 for this gate.`);
if (cap?.appId !== 'com.florivow.app') fail('Capacitor appId must remain com.florivow.app.'); else pass('package ID locked to com.florivow.app');
if (cap?.webDir !== 'dist-app') fail('Capacitor webDir must remain dist-app.'); else pass('native bundle excludes the marketing site');
if (cap?.android?.allowMixedContent !== false) fail('Android mixed content must remain disabled.');

if (release) {
  for (const field of ['operatorName', 'supportEmail', 'publicSiteUrl', 'productionApiUrl']) if (placeholder(release[field])) fail(`${field} still contains a placeholder.`);
  mustHttps(release.publicSiteUrl, 'publicSiteUrl');
  mustHttps(release.productionApiUrl, 'productionApiUrl');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(release.supportEmail || ''))) fail('supportEmail is invalid.');
  if (release.android?.packageId !== 'com.florivow.app') fail('release android.packageId must be com.florivow.app.');
  if (!Number.isInteger(release.android?.versionCode) || release.android.versionCode < 1) fail('android.versionCode must be >= 1.');
  if (!/^\d+\.\d+\.\d+/.test(String(release.android?.versionName || ''))) fail('android.versionName must look like 1.0.0.');
  else pass(`Android store version ${release.android.versionName} (${release.android.versionCode})`);
}

const appEnv = parseEnv(path.join(root, '.env.app.local'));
if (!appEnv) fail('.env.app.local is missing; copy .env.app.local.example and fill production URLs.');
else {
  for (const field of ['VITE_API_BASE_URL','VITE_PUBLIC_SITE_URL','VITE_PRIVACY_POLICY_URL','VITE_ACCOUNT_DELETION_URL','VITE_TERMS_URL']) {
    if (placeholder(appEnv[field])) fail(`${field} is missing or still a placeholder in .env.app.local.`);
    mustHttps(appEnv[field], field);
  }
  if (release && String(appEnv.VITE_API_BASE_URL || '').replace(/\/+$/, '') !== String(release.productionApiUrl || '').replace(/\/+$/, '')) fail('VITE_API_BASE_URL does not match release productionApiUrl.');
}

const serverEnv = parseEnv(path.join(root, '.env.production.local'));
if (!serverEnv) fail('.env.production.local is missing; copy .env.production.example and fill your production server values.');
else {
  if (serverEnv.NODE_ENV !== 'production') fail('NODE_ENV must be production in .env.production.local.');
  if (String(serverEnv.SESSION_COOKIE_SAMESITE || '').toLowerCase() !== 'none') fail('SESSION_COOKIE_SAMESITE must be None for the native cross-site HTTPS API session.');
  const origins = String(serverEnv.CLIENT_ORIGIN || '').split(',').map(x => x.trim());
  if (!origins.includes('https://localhost')) fail('CLIENT_ORIGIN must include https://localhost for the Capacitor Android WebView.');
  if (release && !origins.includes(String(release.publicSiteUrl || '').replace(/\/+$/, ''))) warn('CLIENT_ORIGIN does not include publicSiteUrl; web cloud sign-in may fail if the website uses the API directly.');
}

for (const file of ['privacy.html','account-deletion.html','terms.html']) {
  const full = path.join(root, 'public', file);
  if (!existsSync(full)) { fail(`public/${file} is missing. Run npm run legal:build.`); continue; }
  const text = readFileSync(full, 'utf8');
  if (/data-release-draft="true"|YOUR-|example\.com/i.test(text)) fail(`public/${file} is still a draft. Run npm run legal:build after filling release config.`);
  if (release && !text.includes(String(release.supportEmail))) fail(`public/${file} does not contain the configured support email.`);
}
if (existsSync(path.join(root, 'public', 'privacy.html'))) pass('public privacy/terms/deletion resources present');

const database = readFileSync(path.join(root, 'server', 'database.mjs'), 'utf8');
const serverApp = readFileSync(path.join(root, 'server', 'app.mjs'), 'utf8');
const security = readFileSync(path.join(root, 'server', 'security.mjs'), 'utf8');
if (!database.includes('deleteAuditByAccount')) fail('Account deletion must remove account-linked audit events.');
if (!serverApp.includes('statements.deleteAuditByAccount.run(account.id)')) fail('DELETE /v1/account is not clearing account-linked audit records.');
if (!security.includes('SameSite=${')) fail('Session cookie SameSite is not configurable for native release.');
else pass('account deletion and native cookie contract hardened');

const androidRoot = path.join(root, 'android');
if (!existsSync(androidRoot)) fail('android/ is missing. Run npm run android:bootstrap.');
else {
  const variables = path.join(androidRoot, 'variables.gradle');
  if (!existsSync(variables) || !/targetSdkVersion\s*=\s*36\b/.test(readFileSync(variables, 'utf8'))) fail('Android targetSdkVersion must be 36.');
  const overlay = path.join(androidRoot, 'florivow-release.gradle');
  if (!existsSync(overlay)) fail('android/florivow-release.gradle is missing. Run npm run android:release-config.');
  else if (release) {
    const text = readFileSync(overlay, 'utf8');
    if (!new RegExp(`versionCode\\s+${release.android.versionCode}\\b`).test(text)) fail('Generated Android versionCode does not match release config.');
    if (!text.includes(`versionName \"${release.android.versionName}\"`)) fail('Generated Android versionName does not match release config.');
  }
  const props = path.join(androidRoot, 'keystore.properties');
  if (!existsSync(props)) fail('android/keystore.properties is missing. Generate the upload key and copy the example.');
  else {
    const text = readFileSync(props, 'utf8');
    if (/CHANGE_ME|YOUR-/i.test(text)) fail('android/keystore.properties still contains placeholder passwords.');
    const storeMatch = text.match(/^storeFile=(.+)$/m);
    if (!storeMatch) fail('android/keystore.properties has no storeFile.');
    else {
      const key = path.resolve(androidRoot, storeMatch[1].trim());
      if (!existsSync(key)) fail(`Upload keystore not found at ${key}.`); else pass('Android upload keystore is present');
    }
  }
}

const checklist = path.join(root, 'release', 'store', 'PLAY-CONSOLE-CHECKLIST.md');
if (!existsSync(checklist)) fail('Play Console checklist is missing.');

async function checkOnline(url, label) {
  try {
    const response = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(10000) });
    if (!response.ok) fail(`${label} returned HTTP ${response.status}.`); else pass(`${label} reachable`);
  } catch (error) { fail(`${label} is not reachable: ${error?.message || 'network error'}`); }
}
if (online && release && appEnv) {
  await checkOnline(`${String(release.productionApiUrl).replace(/\/+$/, '')}/health`, 'production API health');
  await checkOnline(appEnv.VITE_PRIVACY_POLICY_URL, 'privacy policy URL');
  await checkOnline(appEnv.VITE_ACCOUNT_DELETION_URL, 'account deletion URL');
}

console.log('\nFlorivow store release gate');
ok.forEach(item => console.log(`  ✓ ${item}`));
warnings.forEach(item => console.warn(`  ! ${item}`));
if (failures.length) {
  failures.forEach(item => console.error(`  ✗ ${item}`));
  console.error(`\n${failures.length} release blocker${failures.length === 1 ? '' : 's'} remain.\n`);
  process.exitCode = 1;
} else {
  console.log('\nStore release gate passed. Build the signed AAB with: npm run release:bundle\n');
}
