import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = relative => readFile(new URL(`../${relative}`, import.meta.url), 'utf8');

test('Phase 88 loads one final page-simplification layer', async () => {
  const [manifest, css] = await Promise.all([
    read('src/styles/authenticated.css'),
    read('src/styles/workspace-components.css'),
  ]);
  const owner = await read('src/styles/workspace-components.css');
  assert.match(manifest, /workspace-components\.css/);
  assert.doesNotMatch(manifest, /phase88-page-simplification\.css/);
  assert.match(owner, /Consolidated in 1\.61 — Phase 88 page structure ownership/);
  assert.match(owner, /Phase 88 — Page simplification/);
  assert.match(css, /Phase 88 — Page simplification/);
  assert.match(css, /\.progress-first-step/);
  assert.match(css, /\.harvest-first-empty/);
  assert.match(css, /\.fitness-provider-groups/);
});

test('Today keeps the next action and removes repeated weekly and schedule panels', async () => {
  const today = await read('src/components/TodayDashboard.jsx');
  assert.match(today, /hasTodayHistory/);
  assert.match(today, /Ready for your first seed/);
  assert.match(today, /today-missions-section/);
  assert.doesNotMatch(today, /today-detail-grid/);
  assert.doesNotMatch(today, /today-support-grid/);
  assert.doesNotMatch(today, /\[\{ plant: \{ emoji:/);
});

test('Seed Bank opens with a compact first-seed note and simpler catalog facts', async () => {
  const seedBank = await read('src/components/GardenCommercePages.jsx');
  assert.match(seedBank, /seed-bank-starter/);
  assert.match(seedBank, /Choose one seed for your next empty plot/);
  assert.match(seedBank, /Yield \{seed\.yield\}/);
  assert.match(seedBank, /seed\.perennial\?'Regrows':'One harvest'/);
  assert.doesNotMatch(seedBank, /Build a seed collection with intention/);
});

test('Harvest replaces the all-zero dashboard with one route back to Garden', async () => {
  const [pages, app] = await Promise.all([
    read('src/components/GardenCommercePages.jsx'),
    read('src/AuthenticatedApp.jsx'),
  ]);
  assert.match(pages, /hasHarvestData/);
  assert.match(pages, /harvest-first-empty/);
  assert.match(pages, /actionLabel="Go to Garden"/);
  assert.match(app, /onNavigate=\{navigateToPage\}/);
  assert.doesNotMatch(pages, /Latest crop quantity/);
});

test('Progress waits for real data before revealing the full journal', async () => {
  const progress = await read('src/components/ProgressProfilePages.jsx');
  assert.match(progress, /hasProgressData/);
  assert.match(progress, /Complete one action to begin your journal/);
  assert.match(progress, /Choose today’s action/);
  assert.doesNotMatch(progress, /progress-summary-intro/);
});

test('Fitness and Profile reveal advanced content only when it is useful', async () => {
  const [fitness, profile] = await Promise.all([
    read('src/components/FitnessSync.jsx'),
    read('src/components/ProgressProfilePages.jsx'),
  ]);
  assert.match(fitness, /fitness-provider-groups/);
  assert.match(fitness, /Available in this preview/);
  assert.match(fitness, /No activity preview loaded/);
  assert.match(profile, /activeTab === 'profile' && <Card className="profile-identity-card"/);
  assert.match(profile, /profile-tab-grid is-account-only/);
});
