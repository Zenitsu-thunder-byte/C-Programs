import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('Phase 69 opens Today around one clear next step', async () => {
  const today = await read('src/components/TodayDashboard.jsx');

  assert.match(today, /Your next step/);
  assert.match(today, /Start \{focus\.duration\}-minute session/);
  assert.match(today, /remainingActivities\[0\]/);
  assert.match(today, /today-focus-summary/);
  assert.match(today, /Plan a gentle first step/);
});

test('Today initially reveals only the next three missions and offers a full view', async () => {
  const today = await read('src/components/TodayDashboard.jsx');

  assert.match(today, /useState\(false\).*showAllMissions|const \[showAllMissions, setShowAllMissions\] = useState\(false\)/s);
  assert.match(today, /\.slice\(0, 3\)/);
  assert.match(today, /View all missions/);
  assert.match(today, /Show next only/);
  assert.match(today, /showAllMissions && \(/);
});

test('secondary mission controls live inside an accessible three-dot menu', async () => {
  const [today, css] = await Promise.all([
    read('src/components/TodayDashboard.jsx'),
    read('src/styles/dashboard-today.css'),
  ]);

  assert.match(today, /More options for \$\{activity\.title\}/);
  assert.match(today, /role="menu"/);
  assert.match(today, /Move earlier/);
  assert.match(today, /Edit mission/);
  assert.doesNotMatch(today, /today-mission-tools/);
  assert.match(css, /\.today-mission-menu-popover/);
  assert.match(css, /grid-template-columns: auto minmax\(0, 1fr\) auto/);
});
