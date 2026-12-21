import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = relative => readFile(new URL(`../${relative}`, import.meta.url), 'utf8');

test('Phase 78 adds a calm return card and an optional evening reflection', async () => {
  const [today, css] = await Promise.all([
    read('src/components/TodayDashboard.jsx'),
    read('src/styles/daily-return.css'),
  ]);
  assert.match(today, /Today at a glance/);
  assert.match(today, /Nothing needs catching up/);
  assert.match(today, /Continue in \{continuationLabel\}/);
  assert.match(today, /How did today feel\?/);
  assert.match(today, /Not tonight/);
  assert.match(today, /Save reflection/);
  assert.match(css, /Phase 78 — gentle daily return and evening reflection/);
  assert.match(css, /daily-return-card/);
  assert.match(css, /evening-reflection-card/);
});

test('Phase 78 persists return state, syncs it, and makes both prompts optional', async () => {
  const [app, storage, settings, profile, sessionData] = await Promise.all([
    read('src/AuthenticatedApp.jsx'),
    read('src/storageScope.js'),
    read('src/profileSettings.js'),
    read('src/components/ProgressProfilePages.jsx'),
    read('src/components/dashboard/sessionData.js'),
  ]);
  assert.match(storage, /dailyReturn: 'daily-return-v1'/);
  assert.match(app, /\[DATA_KEYS\.dailyReturn\]:dailyReturnState/);
  assert.match(app, /buildDailyReminderCopy/);
  assert.match(settings, /dailyBrief: true/);
  assert.match(settings, /eveningReflection: true/);
  assert.match(profile, /Daily return card/);
  assert.match(profile, /Evening reflection/);
  assert.match(profile, /How recent days felt/);
  assert.match(sessionData, /DEFAULT_DAILY_RETURN_STATE/);
});
