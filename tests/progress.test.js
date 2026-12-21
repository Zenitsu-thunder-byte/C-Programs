import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateProgressData,
  dateKeyFromValue,
  getActivityCompletionDates,
  getHabitCompletionDates,
} from '../src/progress.js';
import { getLocalDateKey } from '../src/utils.js';

test('completion histories are validated, deduplicated, and sorted', () => {
  assert.deepEqual(getActivityCompletionDates({
    completionHistory: ['2026-08-02', 'bad', '2026-08-01', '2026-08-02'],
    completedDate: '2026-08-03',
  }), ['2026-08-01', '2026-08-02', '2026-08-03']);

  assert.deepEqual(getHabitCompletionDates({
    completionHistory: ['2026-07-31', '2026-07-31'],
    lastCompletedDate: '2026-08-01',
  }), ['2026-07-31', '2026-08-01']);
  assert.equal(dateKeyFromValue('not-a-date'), null);
});

test('progress totals, XP, badges, current steps, and verified workouts use real records', () => {
  const today = getLocalDateKey();
  const activities = [{
    id: 'code',
    category: 'Learning',
    duration: 30,
    actualMinutes: 35,
    completedDate: today,
    completionHistory: [today],
    totalCompletions: 1,
  }];
  const habits = [{
    id: 'read',
    title: 'Read daily',
    streak: 7,
    lastCompletedDate: today,
    completionHistory: [today],
  }];
  const fitnessData = {
    date: today,
    steps: 9000,
    workouts: [{ id: 'run', date: today, verified: true, steps: 7500, duration: 30 }],
  };
  const plots = Array.from({ length: 4 }, (_, index) => ({ id: index, plant: { growth: 50 } }));
  const inventory = { apple: 2 };

  const result = calculateProgressData({ activities, habits, fitnessData, plots, inventory });
  assert.equal(result.activityCompletions, 1);
  assert.equal(result.habitCompletions, 1);
  assert.equal(result.lifetimeActions, 2);
  assert.equal(result.bestStreak, 7);
  assert.equal(result.activeMinutesToday, 35);
  assert.equal(result.stepsToday, 9000);
  assert.equal(result.verifiedWorkouts.length, 1);
  assert.equal(result.totalFruit, 2);
  assert.equal(result.plantedPlots, 4);
  assert.equal(result.xp, 27);
  assert.ok(result.earnedBadges.some(badge => badge.id === 'first-action'));
  assert.ok(result.earnedBadges.some(badge => badge.id === 'streak-seven'));
  assert.ok(result.earnedBadges.some(badge => badge.id === 'verified-mover'));
  assert.ok(result.earnedBadges.some(badge => badge.id === 'harvest'));
  assert.ok(result.earnedBadges.some(badge => badge.id === 'garden-four'));
});
