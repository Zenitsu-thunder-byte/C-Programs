import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { buildWeeklyReflectionData } from '../src/progress.js';

const read = relative => readFile(new URL(`../${relative}`, import.meta.url), 'utf8');

test('weekly reflection turns saved dates into calm, useful guidance', () => {
  const endDate = new Date('2026-08-03T12:00:00');
  const activities = [{
    id: 'code',
    title: 'Coding practice',
    category: 'Learning',
    completionHistory: ['2026-07-28', '2026-08-02', '2026-08-03', '2026-07-21'],
  }];
  const habits = [
    {
      id: 'read',
      title: 'Read ten pages',
      emoji: '📚',
      scheduledDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      completionHistory: ['2026-07-28', '2026-08-02', '2026-08-03'],
    },
    {
      id: 'stretch',
      title: 'Gentle stretch',
      scheduledDays: ['Mon', 'Wed', 'Fri'],
      completionHistory: [],
    },
  ];
  const fitnessData = { workouts: [{ date: '2026-08-02', verified: true }] };

  const result = buildWeeklyReflectionData({ activities, habits, fitnessData, endDate });

  assert.equal(result.totalActions, 6);
  assert.equal(result.activeDays, 3);
  assert.equal(result.bestDay.label, 'Aug 3');
  assert.equal(result.bestDay.total, 2);
  assert.equal(result.strongestHabit.title, 'Read ten pages');
  assert.equal(result.verifiedMovement, 1);
  assert.equal(result.focus.route, 'habits');
  assert.match(result.focus.title, /Gentle stretch/);
  assert.doesNotMatch(result.trendText, /failed|lost|punish|catch up/i);
});

test('an empty week recommends one manageable action instead of guilt', () => {
  const result = buildWeeklyReflectionData({ endDate: new Date('2026-08-03T12:00:00') });
  assert.equal(result.totalActions, 0);
  assert.equal(result.focus.route, 'today');
  assert.match(result.headline, /one small step/i);
  assert.match(result.recovery.text, /small restart|easy action|repeat tomorrow/i);
});

test('Progress renders the weekly reflection and connects its action to navigation', async () => {
  const [page, css, app] = await Promise.all([
    read('src/components/ProgressProfilePages.jsx'),
    read('src/styles/dashboard-progress-profile.css'),
    read('src/AuthenticatedApp.jsx'),
  ]);

  assert.match(page, /Weekly reflection/);
  assert.match(page, /One focus for next week/);
  assert.match(page, /Recovery cue/);
  assert.match(page, /onNavigate\?\.\(weeklyReflection\.focus\.route\)/);
  assert.match(css, /\.progress-weekly-reflection/);
  assert.match(css, /\.progress-reflection-focus/);
  assert.match(app, /EnhancedProgressPage[\s\S]*onNavigate=\{navigateToPage\}/);
});
