import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const manifest = readFileSync(new URL('../src/styles/authenticated.css', import.meta.url), 'utf8');
const dashboardUi = readFileSync(new URL('../src/components/DashboardUI.jsx', import.meta.url), 'utf8');
const primitives = readFileSync(new URL('../src/components/workspace/WorkspacePrimitives.jsx', import.meta.url), 'utf8');
const styles = readFileSync(new URL('../src/styles/workspace-components.css', import.meta.url), 'utf8');
const commerce = readFileSync(new URL('../src/components/GardenCommercePages.jsx', import.meta.url), 'utf8');
const progress = readFileSync(new URL('../src/components/ProgressProfilePages.jsx', import.meta.url), 'utf8');
const today = readFileSync(new URL('../src/components/TodayDashboard.jsx', import.meta.url), 'utf8');
const habits = readFileSync(new URL('../src/components/HabitsPage.jsx', import.meta.url), 'utf8');
const fitness = readFileSync(new URL('../src/components/FitnessSync.jsx', import.meta.url), 'utf8');

test('Phase 87 introduces one reusable workspace component library', () => {
  for (const name of ['WorkspaceHeader', 'ResourceBar', 'WorkspaceTabs', 'WorkspacePage', 'SectionCard', 'MetricCard', 'EmptyState', 'ResponsiveDrawer']) {
    assert.match(primitives, new RegExp(`export function ${name}`));
    assert.match(dashboardUi, new RegExp(name));
  }
  assert.match(manifest, /workspace-components\.css/);
});

test('shared pages use the workspace page and empty-state primitives', () => {
  assert.match(today, /<WorkspacePage/);
  assert.match(today, /<EmptyState/);
  assert.match(habits, /<WorkspacePage/);
  assert.match(habits, /<EmptyState/);
  assert.match(fitness, /<WorkspacePage/);
  assert.match(progress, /<WorkspacePage/);
  assert.match(progress, /WorkspaceMetricCard/);
});

test('Seed Bank and Harvest share metrics, empty states, and a responsive market drawer', () => {
  assert.match(commerce, /<MetricCard/);
  assert.match(commerce, /<EmptyState/);
  assert.match(commerce, /<ResponsiveDrawer/);
  assert.match(commerce, /<WorkspacePage/);
});

test('workspace components provide compact responsive behavior and accessible drawer semantics', () => {
  assert.match(styles, /workspace-responsive-drawer__trigger/);
  assert.match(styles, /@media \(max-width: 900px\)/);
  assert.match(primitives, /role="dialog"/);
  assert.match(primitives, /aria-modal="true"/);
  assert.match(primitives, /event\.key === 'Escape'/);
  assert.match(primitives, /triggerRef\.current\?\.focus/);
});
