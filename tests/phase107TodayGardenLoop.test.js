import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('Today offers editable routine templates and an honest live reward preview', async () => {
  const source = await read('src/components/TodayDashboard.jsx');
  assert.match(source, /MISSION_TEMPLATES/);
  assert.match(source, /Morning meditation/);
  assert.match(source, /Read and learn/);
  assert.match(source, /Strength training/);
  assert.match(source, /Drink water/);
  assert.match(source, /Evening wind-down/);
  assert.match(source, /mission-editor-preview/);
  assert.match(source, /getMissionReward/);
});

test('Mission completion creates one actionable reward-to-Garden handoff', async () => {
  const source = await read('src/components/TodayDashboard.jsx');
  assert.match(source, /setCompletionReward\(\{title:activity\.title,petals:reward,water:WATER_DROPS_PER_COMPLETION/);
  assert.match(source, /function RewardBridge/);
  assert.match(source, /Mission complete/);
  assert.match(source, /gardenNextAction/);
  assert.match(source, /Collect \$\{readyToHarvest\}/);
  assert.match(source, /Water \$\{thirstyPlants===1/);
  assert.match(source, /label:'Plant a seed'/);
});

test('Today distinguishes start, running, and paused timer actions', async () => {
  const source = await read('src/components/TodayDashboard.jsx');
  assert.match(source, /Open running timer/);
  assert.match(source, /Resume focus session/);
  assert.match(source, /Start focus session/);
  assert.match(source, /Rewards go directly to your Garden/);
});

test('The reward bridge and template picker remain responsive and accessible', async () => {
  const [source, css] = await Promise.all([
    read('src/components/TodayDashboard.jsx'),
    read('src/styles/workspace-final.css'),
  ]);
  assert.match(source, /aria-labelledby="today-reward-title"/);
  assert.match(css, /Release 1\.56 — Today-to-Garden product loop/);
  assert.match(css, /\.today-reward-bridge__actions button\s*\{[\s\S]*min-height:\s*44px/);
  assert.match(css, /\.mission-template-picker button\s*\{[\s\S]*min-height:\s*44px/);
  assert.match(css, /@media \(max-width:\s*720px\)[\s\S]*\.today-reward-bridge/);
});

test('Garden uses the optimized transparent soil artwork', async () => {
  const garden = await read('src/components/EnhancedPages.jsx');
  assert.match(garden, /empty-soil\.webp/);
  assert.doesNotMatch(garden, /empty-soil\.png/);
});
