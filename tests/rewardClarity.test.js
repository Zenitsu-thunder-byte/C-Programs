import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('Phase 72 exposes a compact wallet for every core reward', async () => {
  const wallet = await read('src/components/RewardWallet.jsx');
  for (const label of ['Petals', 'Water drops', 'Wild seeds', 'Garden XP']) {
    assert.match(wallet, new RegExp(label));
  }
  for (const action of ['Open Seed Bank', 'Water my plant', 'Plant a seed', 'View garden level']) {
    assert.match(wallet, new RegExp(action));
  }
  assert.match(wallet, /className="reward-wallet-trigger"/);
  assert.match(wallet, /role="dialog"/);
  assert.match(wallet, /getGardenLevelProgress/);
});

test('first-time reward explanations are persisted and queued safely', async () => {
  const [wallet, app, storage, defaults] = await Promise.all([
    read('src/components/RewardWallet.jsx'),
    read('src/AuthenticatedApp.jsx'),
    read('src/storageScope.js'),
    read('src/components/dashboard/sessionData.js'),
  ]);
  assert.match(wallet, /const \[coachQueue, setCoachQueue\]/);
  assert.match(wallet, /REWARD_ORDER\.filter/);
  assert.match(wallet, /earned\.map\(resource/);
  assert.match(wallet, /Reward unlocked/);
  assert.match(storage, /rewardGuideSeen: 'reward-guide-seen-v1'/);
  assert.match(defaults, /\[DATA_KEYS\.rewardGuideSeen\]: \{\}/);
  assert.match(app, /\[DATA_KEYS\.rewardGuideSeen\]:rewardGuideSeen/);
});

test('resource chips open and focus the matching reward explanation', async () => {
  const dashboardUi = await read('src/components/DashboardUI.jsx');
  assert.match(dashboardUi, /florivow:open-reward-wallet/);
  assert.match(dashboardUi, /detail: \{ resource: resourceKey \}/);
  assert.match(dashboardUi, /Open reward wallet/);
  assert.doesNotMatch(dashboardUi, /filter: 'blur/);
});

test('reward wallet is responsive and respects accessibility preferences', async () => {
  const [manifest, css] = await Promise.all([
    read('src/styles/authenticated.css'),
    read('src/styles/reward-wallet.css'),
  ]);
  assert.match(manifest, /reward-wallet\.css/);
  assert.match(css, /Phase 72 — reward clarity and compact wallet/);
  assert.match(css, /@media \(max-width: 620px\)/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /@media \(prefers-reduced-transparency: reduce\)/);
});
