import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDailyReminderCopy,
  createReturnVisitSnapshot,
  dismissDailyBrief,
  dismissEveningReflection,
  normalizeDailyReturnState,
  saveEveningReflection,
  shouldOfferEveningReflection,
  shouldShowDailyBrief,
} from '../src/dailyReturn.js';

test('daily return snapshots distinguish a new day and a longer break', () => {
  const snapshot = createReturnVisitSnapshot({
    lastVisitDate: '2026-08-01',
    lastOpenedAt: new Date(2026, 7, 1, 9).getTime(),
    lastPage: 'garden',
  }, {
    now: new Date(2026, 7, 3, 8).getTime(),
    currentDateKey: '2026-08-03',
  });

  assert.equal(snapshot.firstVisitToday, true);
  assert.equal(snapshot.gapDays, 2);
  assert.equal(snapshot.returningAfterBreak, true);
  assert.equal(snapshot.previousPage, 'garden');
});

test('the daily brief can be dismissed for one date without disabling future days', () => {
  const visit = { firstVisitToday: true, returningAfterBreak: false, previousPage: 'today' };
  const initial = normalizeDailyReturnState({});
  assert.equal(shouldShowDailyBrief({ state: initial, visit, dateKey: '2026-08-03' }), true);

  const dismissed = dismissDailyBrief(initial, '2026-08-03');
  assert.equal(shouldShowDailyBrief({ state: dismissed, visit, dateKey: '2026-08-03' }), false);
  assert.equal(shouldShowDailyBrief({ state: dismissed, visit, dateKey: '2026-08-04' }), true);
});

test('evening reflection appears only after progress and saves a private daily note', () => {
  const evening = new Date(2026, 7, 3, 20, 15).getTime();
  const initial = normalizeDailyReturnState({});
  assert.equal(shouldOfferEveningReflection({ state: initial, dateKey: '2026-08-03', now: evening, completedCount: 0 }), false);
  assert.equal(shouldOfferEveningReflection({ state: initial, dateKey: '2026-08-03', now: evening, completedCount: 1 }), true);

  const saved = saveEveningReflection(initial, { dateKey: '2026-08-03', mood: 'proud', note: 'I kept the plan small.', savedAt: evening });
  assert.equal(saved.reflections['2026-08-03'].mood, 'proud');
  assert.equal(saved.reflections['2026-08-03'].note, 'I kept the plan small.');
  assert.equal(shouldOfferEveningReflection({ state: saved, dateKey: '2026-08-03', now: evening, completedCount: 1 }), false);

  const skipped = dismissEveningReflection(initial, '2026-08-03');
  assert.equal(shouldOfferEveningReflection({ state: skipped, dateKey: '2026-08-03', now: evening, completedCount: 1 }), false);
});

test('reminders point to the most useful next destination', () => {
  assert.deepEqual(buildDailyReminderCopy({ readyToHarvest: 2 }), {
    title: 'Your garden has something ready 🌿',
    body: '2 harvests are waiting for you.',
    target: 'garden',
  });

  const mission = buildDailyReminderCopy({ remainingActivities: [{ title: 'Read for 20 minutes', emoji: '📚' }] });
  assert.equal(mission.target, 'today');
  assert.match(mission.body, /Read for 20 minutes/);

  const complete = buildDailyReminderCopy({ completedCount: 2, waterDrops: 3 });
  assert.equal(complete.target, 'garden');
  assert.match(complete.body, /3 water drops/);
});
