import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = relative => readFile(new URL(`../${relative}`, import.meta.url), 'utf8');

test('Phase 79 loads one final premium workspace layer after prior authenticated styles', async () => {
  const [manifest, css] = await Promise.all([
    read('src/styles/authenticated.css'),
    read('src/styles/authenticated-foundation.css'),
  ]);

  assert.match(manifest, /daily-return\.css';\s*@import '\.\/authenticated-foundation\.css';/);
  assert.match(css, /Phase 79 — Premium workspace/);
  assert.match(css, /Phase 79 — Premium garden workspace/);
  assert.match(css, /grid-template-columns: 4\.8rem minmax\(0, 1fr\) 14\.2rem/);
  assert.match(css, /\.garden-window-panel/);
  assert.match(css, /\.bush-plot-grid/);
});

test('Garden remains a live workspace with resources, tour, status, unlocks and rewards', async () => {
  const garden = await read('src/components/EnhancedPages.jsx');

  assert.match(garden, /Florivow Meadow/);
  assert.match(garden, /data-resource="water"/);
  assert.match(garden, /Garden status/);
  assert.match(garden, /View progress/);
  assert.match(garden, /Next unlock/);
  assert.match(garden, /florivow:open-reward-wallet/);
  assert.match(garden, /garden-guided-tour/);
});

test('Today uses real activity and plot data for the approved overview composition', async () => {
  const today = await read('src/components/TodayDashboard.jsx');

  assert.match(today, /today-overview-grid/);
  assert.match(today, /today-garden-preview/);
  assert.match(today, /hasTodayHistory/);
  assert.match(today, /Up next/);
  assert.doesNotMatch(today, /today-detail-grid/);
  assert.doesNotMatch(today, /today-support-grid/);
  assert.match(today, /activityWasCompletedOn/);
  assert.match(today, /plots\.filter\(plot => plot\?\.plant\)/);
  assert.doesNotMatch(today, /Math\.random\(/);
});
