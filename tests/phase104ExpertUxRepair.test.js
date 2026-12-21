import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('starter habits use the shared activity photography catalogue', async () => {
  const data = await read('src/data.js');
  assert.match(data, /import \{ ACTIVITY_VISUALS \} from ['"]\.\/activityVisuals\.js['"]/);
  assert.match(data, /Morning Meditation[\s\S]*image:\s*ACTIVITY_VISUALS\.meditation/);
  assert.match(data, /Move for 30 Minutes[\s\S]*image:\s*ACTIVITY_VISUALS\.running/);
  assert.match(data, /Read & Learn[\s\S]*image:\s*ACTIVITY_VISUALS\.reading/);
  assert.match(data, /Digital Sunset[\s\S]*image:\s*ACTIVITY_VISUALS\.sleep/);
});

test('legacy saved botanical images are repaired from one canonical resolver', async () => {
  const visuals = await read('src/activityVisuals.js');
  const app = await read('src/AuthenticatedApp.jsx');
  const habits = await read('src/components/HabitsPage.jsx');

  assert.match(visuals, /mind:\s*['"]meditation['"]/);
  assert.match(visuals, /body:\s*['"]running['"]/);
  assert.match(visuals, /learn:\s*['"]reading['"]/);
  assert.match(visuals, /rest:\s*['"]sleep['"]/);
  assert.match(visuals, /export function migrateActivityImages/);
  assert.match(visuals, /if \(isUserActivityImage\(explicitImage\)\) return explicitImage/);
  assert.match(app, /setHabits\(current\s*=>\s*migrateActivityImages\(current\)\)/);
  assert.match(app, /setActivities\(current\s*=>\s*migrateActivityImages\(current\)\)/);
  assert.match(habits, /image:\s*getActivityImage\(habit\)/);
});

test('expanded habits describe the activity while keeping growth as secondary metadata', async () => {
  const habits = await read('src/components/HabitsPage.jsx');
  assert.match(habits, /<small>Current habit<\/small>/);
  assert.match(habits, /\{habit\.title\}<\/b>/);
  assert.match(habits, /\{stage\.name\} garden stage/);
  assert.doesNotMatch(habits, /<small>Current stage<\/small><b>\{stage\.name\}<\/b>/);
});

test('Garden route uses the same full-width ecosystem navigation as Seed Bank and Harvest', async () => {
  const garden = await read('src/components/EnhancedPages.jsx');
  const styles = await read('src/styles/workspace-final.css');
  const manifest = await read('src/styles/authenticated.css');
  const tabsIndex = garden.indexOf('<div className="garden-route-tabs-shell">');
  const bodyIndex = garden.indexOf('<div className="garden-window-body is-streamlined">');

  assert.ok(tabsIndex >= 0, 'Garden route tab shell should exist');
  assert.ok(bodyIndex > tabsIndex, 'Garden tabs should sit before the scene body in normal document flow');
  assert.match(garden, /garden-route-tabs-shell[\s\S]*<GardenEcosystemTabs active="garden" \/>/);
  assert.match(styles, /\.garden-route-tabs-shell[\s\S]*width:\s*100%/);
  assert.match(manifest, /workspace-final\.css/);
});
