import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const routes = fs.readFileSync(new URL('../src/components/dashboard/routes.jsx', import.meta.url), 'utf8');
const shell = fs.readFileSync(new URL('../src/components/dashboard/DashboardShell.jsx', import.meta.url), 'utf8');
const dashboardUi = fs.readFileSync(new URL('../src/components/DashboardUI.jsx', import.meta.url), 'utf8');
const today = fs.readFileSync(new URL('../src/components/TodayDashboard.jsx', import.meta.url), 'utf8');
const habits = fs.readFileSync(new URL('../src/components/HabitsPage.jsx', import.meta.url), 'utf8');
const fitness = fs.readFileSync(new URL('../src/components/FitnessSync.jsx', import.meta.url), 'utf8');
const garden = fs.readFileSync(new URL('../src/components/EnhancedPages.jsx', import.meta.url), 'utf8');

test('Phase 68 persistent navigation contains only four clear destinations', () => {
  const appNav = routes.match(/export const APP_NAV = \[([\s\S]*?)\n\];/)?.[1] || '';
  assert.equal((appNav.match(/\{ id:/g) || []).length, 4);
  for (const label of ['Today', 'Garden', 'Progress', 'Profile']) {
    assert.match(appNav, new RegExp(`label: '${label}'`));
  }
  for (const hiddenLabel of ['Habits', 'Seed Bank', 'Harvest', 'Fitness Sync']) {
    assert.doesNotMatch(appNav, new RegExp(`label: '${hiddenLabel}'`));
  }
  assert.match(shell, /primaryItems\.map/);
  assert.match(shell, /mobile-dock-wallet/);
  assert.match(shell, /Open rewards wallet/);
  assert.doesNotMatch(shell, />More<\/span>/);
});

test('supporting routes remain deep-linkable and highlight their parent destination', () => {
  assert.match(routes, /id: 'habits', path: '\/habits', parent: 'today'/);
  assert.match(routes, /id: 'fitness', path: '\/fitness', parent: 'today'/);
  assert.match(routes, /id: 'plant', path: '\/plant', parent: 'garden'/);
  assert.match(routes, /id: 'harvest', path: '\/harvest', parent: 'garden'/);
  assert.match(routes, /export function getPrimaryPage/);
  assert.match(shell, /getPrimaryPage\(page\) === id/);
});

test('Today and Garden expose contextual section tabs', () => {
  assert.match(dashboardUi, /export function TodayWorkspaceTabs/);
  assert.match(dashboardUi, /label: 'Today'[\s\S]*label: 'Habits'[\s\S]*label: 'Fitness'/);
  assert.match(dashboardUi, /label: 'My Garden'[\s\S]*label: 'Seed Bank'[\s\S]*label: 'Harvest'/);
  assert.match(today, /<TodayWorkspaceTabs active="today"/);
  assert.match(habits, /<TodayWorkspaceTabs active="habits"/);
  assert.match(fitness, /<TodayWorkspaceTabs active="fitness"/);
  assert.match(garden, /<GardenEcosystemTabs active="garden"/);
});
