import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const configPath = path.join(root, 'release', 'release-config.local.json');
const fail = message => { console.error(`\nFlorivow legal build stopped: ${message}\n`); process.exit(1); };
if (!existsSync(configPath)) fail('Copy release/release-config.local.json.example to release/release-config.local.json and fill your real operator/domain details.');

let config;
try { config = JSON.parse(readFileSync(configPath, 'utf8')); } catch { fail('release-config.local.json is not valid JSON.'); }
const required = ['operatorName', 'supportEmail', 'publicSiteUrl'];
for (const key of required) {
  const value = String(config[key] || '').trim();
  if (!value || /YOUR-|example\.com|example$/i.test(value)) fail(`${key} still contains a placeholder.`);
}
if (!/^https:\/\//i.test(config.publicSiteUrl)) fail('publicSiteUrl must use HTTPS.');
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(config.supportEmail)) fail('supportEmail must be a valid email address.');

const esc = value => String(value).replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[ch]));
const site = String(config.publicSiteUrl).replace(/\/+$/, '');
const operator = esc(config.operatorName);
const email = esc(config.supportEmail);
const updated = new Date().toISOString().slice(0, 10);

const style = `
:root{font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#183c2c;background:#f6f8ef}*{box-sizing:border-box}body{margin:0;background:linear-gradient(180deg,#f8faF2,#eef4e5);color:#183c2c}.wrap{width:min(900px,calc(100% - 32px));margin:0 auto;padding:56px 0 80px}.brand{display:inline-flex;align-items:center;gap:10px;font-weight:900;letter-spacing:-.03em;color:#183c2c;text-decoration:none}.brand i{display:grid;place-items:center;width:38px;height:38px;border-radius:13px;background:#183c2c;color:#eaf4cc;font-style:normal}.card{margin-top:30px;padding:clamp(24px,5vw,52px);border:1px solid rgba(24,60,44,.12);border-radius:30px;background:rgba(255,255,255,.82);box-shadow:0 24px 70px rgba(24,60,44,.08)}h1{font-size:clamp(36px,7vw,64px);line-height:.98;letter-spacing:-.055em;margin:10px 0 14px}h2{font-size:22px;margin:34px 0 8px}p,li{font-size:16px;line-height:1.72;color:#4e6357}strong{color:#183c2c}a{color:#1d6b45}.meta{font-size:13px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#6d826f}.actions{display:flex;flex-wrap:wrap;gap:12px;margin-top:24px}.button{display:inline-flex;align-items:center;justify-content:center;min-height:46px;padding:0 18px;border-radius:999px;background:#183c2c;color:#fff;text-decoration:none;font-weight:800}.button.secondary{background:#edf4e6;color:#183c2c;border:1px solid rgba(24,60,44,.14)}footer{margin-top:24px;font-size:13px;color:#6d826f}@media(max-width:600px){.wrap{padding-top:28px}.card{border-radius:22px;padding:24px}h1{font-size:42px}}`;

function page(title, eyebrow, body) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} · Florivow</title><meta name="robots" content="index,follow"><style>${style}</style></head><body><main class="wrap"><a class="brand" href="${site}/"><i>🌱</i>Florivow</a><article class="card"><p class="meta">${esc(eyebrow)} · Updated ${updated}</p>${body}</article><footer>Operated by ${operator} · <a href="mailto:${email}">${email}</a></footer></main></body></html>`;
}

const privacy = page('Privacy Policy', 'Privacy', `
<h1>Privacy Policy</h1>
<p>This policy explains how <strong>${operator}</strong> handles information when you use Florivow on the web or in the mobile app.</p>
<h2>Information Florivow uses</h2>
<ul><li><strong>Account information:</strong> name and email address when you create a cloud account. Passwords are stored only as protected password records; recovery keys are stored only as protected fingerprints.</li><li><strong>Garden and habit data:</strong> habits, missions, garden state, progress, profile settings, achievements, and related app activity that you choose to save.</li><li><strong>Fitness verification:</strong> during an active GPS workout, precise location samples are processed on your device to calculate movement and distance. Raw in-progress route samples are checkpointed locally and are not included in Florivow cloud garden sync. Derived workout information such as duration, distance and verification status may be saved with your progress.</li><li><strong>Security data:</strong> the API may create security audit records using one-way hashes of network address and user-agent information to help detect abuse and protect accounts.</li></ul>
<h2>Where data is stored</h2><p>Florivow keeps a scoped local cache on your device. If cloud sync is enabled, account and synced garden data are also stored by Florivow's production API. Hosting and infrastructure providers may process limited technical data needed to deliver the service.</p>
<h2>Advertising and analytics</h2><p>The current Florivow v1.0 application does not include a third-party advertising SDK or third-party behavioral analytics SDK. If this changes, this policy and the store Data Safety disclosure must be updated before that version is released.</p>
<h2>How information is used</h2><p>Information is used to provide sign-in, synchronize your garden, calculate progress, verify supported activities, restore sessions, prevent abuse, and operate the service. Florivow does not sell personal information.</p>
<h2>Retention and deletion</h2><p>Cloud account and garden information is retained while your account exists. You can delete the account from <strong>Profile → Data & Privacy</strong>. Account deletion removes the cloud account, active sessions, synced garden and account-linked security audit events. Local data is removed from the current device at the same time. Data may remain temporarily in infrastructure backups until those backups rotate.</p>
<h2>Your controls</h2><p>You can export a portable local backup, change your password, rotate your recovery key, change privacy preferences, or permanently delete your account. See the <a href="${site}/account-deletion.html">account deletion page</a> for instructions.</p>
<h2>Contact</h2><p>For privacy questions or data requests, contact <a href="mailto:${email}">${email}</a>.</p>
<div class="actions"><a class="button" href="${site}/account-deletion.html">Account deletion</a><a class="button secondary" href="${site}/terms.html">Terms of Use</a></div>`);

const deletion = page('Account Deletion', 'Data controls', `
<h1>Delete your Florivow account</h1>
<p>Florivow provides account deletion <strong>inside the app</strong> and an outside-the-app request path on this page.</p>
<h2>Delete from the app</h2><ol><li>Open Florivow and sign in.</li><li>Open <strong>Profile</strong>.</li><li>Choose <strong>Data & Privacy</strong>.</li><li>Select <strong>Delete cloud account and garden</strong>.</li><li>Enter your password and type <strong>DELETE</strong> to confirm.</li></ol>
<p>This removes the account, active sessions, synced garden, account-linked security audit events and the current device's Florivow cache. The action is permanent unless you exported a backup first.</p>
<h2>If you cannot access the app</h2><p>Send an account-deletion request from the email address used for your Florivow account to <a href="mailto:${email}?subject=Florivow%20account%20deletion%20request">${email}</a>. Include the words <strong>Florivow account deletion request</strong>. Florivow may ask you to verify control of the account before deletion is completed.</p>
<h2>What may remain temporarily</h2><p>Deleted data can remain for a limited time in encrypted or infrastructure backups until those backups rotate, where applicable. Florivow does not restore deleted accounts from backups for normal product use.</p>
<div class="actions"><a class="button" href="mailto:${email}?subject=Florivow%20account%20deletion%20request">Request deletion by email</a><a class="button secondary" href="${site}/privacy.html">Privacy policy</a></div>`);

const terms = page('Terms of Use', 'Terms', `
<h1>Terms of Use</h1>
<p>These terms govern your use of Florivow, operated by <strong>${operator}</strong>.</p>
<h2>Using Florivow</h2><p>Use Florivow lawfully and do not attempt to interfere with the service, bypass security controls, access another person's account, or misuse automated interfaces.</p>
<h2>Your account</h2><p>You are responsible for keeping your password and recovery key private. You may delete your account at any time from Profile → Data & Privacy.</p>
<h2>Wellness information</h2><p>Florivow is a habit, productivity and garden-progression tool. It is not medical advice, diagnosis, treatment, or an emergency service. Fitness verification and progress indicators are informational product features.</p>
<h2>Availability</h2><p>Florivow may change, suspend, or discontinue features as the product evolves. Reasonable care is taken to protect data, but no online service can guarantee uninterrupted availability.</p>
<h2>Your content and backups</h2><p>You remain responsible for information you enter into Florivow. Export a portable backup before permanent deletion if you want to keep a copy of your garden data.</p>
<h2>Contact</h2><p>Questions about these terms can be sent to <a href="mailto:${email}">${email}</a>.</p>
<div class="actions"><a class="button" href="${site}/privacy.html">Privacy policy</a><a class="button secondary" href="${site}/account-deletion.html">Account deletion</a></div>`);

mkdirSync(path.join(root, 'public'), { recursive: true });
writeFileSync(path.join(root, 'public', 'privacy.html'), privacy);
writeFileSync(path.join(root, 'public', 'account-deletion.html'), deletion);
writeFileSync(path.join(root, 'public', 'terms.html'), terms);
console.log('Florivow legal pages generated for', site);
