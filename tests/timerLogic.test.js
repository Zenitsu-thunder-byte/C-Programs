import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkpointTimerState,
  createTimerState,
  formatTime,
  getElapsed,
  isTimerForDate,
  pauseTimerState,
  readStoredTimer,
  resumeTimerState,
} from '../src/timerLogic.js';
import { MemoryStorage } from './helpers/browserStorage.js';

const DATE = '2026-08-02';

test('timer creation, checkpointing, pausing, and resuming preserve exact elapsed time', () => {
  const started = createTimerState('code-30', DATE, 1_000);
  assert.equal(getElapsed(started, 6_000, DATE), 5_000);

  const checkpoint = checkpointTimerState(started, { now: 6_000, dateKey: DATE });
  assert.equal(checkpoint.elapsedBeforeStart, 5_000);
  assert.equal(getElapsed(checkpoint, 9_000, DATE), 8_000);

  const paused = pauseTimerState(checkpoint, { now: 9_000, dateKey: DATE });
  assert.equal(paused.status, 'paused');
  assert.equal(paused.elapsedBeforeStart, 8_000);
  assert.equal(getElapsed(paused, 50_000, DATE), 8_000);

  const resumed = resumeTimerState(paused, { now: 20_000, dateKey: DATE });
  assert.equal(getElapsed(resumed, 25_000, DATE), 13_000);
});

test('restoring a running timer captures time since its last checkpoint and pauses safely', () => {
  const storage = new MemoryStorage();
  storage.setItem('timer', JSON.stringify({
    activityId: 'read-20',
    status: 'running',
    startedAt: 10_000,
    elapsedBeforeStart: 4_000,
    lastCheckpointAt: 10_000,
    interrupted: false,
    date: DATE,
  }));

  const restored = readStoredTimer(storage, 'timer', { dateKey: DATE, now: 16_500 });
  assert.equal(restored.status, 'paused');
  assert.equal(restored.interrupted, true);
  assert.equal(restored.elapsedBeforeStart, 10_500);
});

test('invalid, corrupt, and previous-day timers are removed', () => {
  const storage = new MemoryStorage();
  storage.setItem('timer', '{broken');
  assert.equal(readStoredTimer(storage, 'timer', { dateKey: DATE }), null);
  assert.equal(storage.getItem('timer'), null);

  storage.setItem('timer', JSON.stringify(createTimerState('walk-20', '2026-08-01', 0)));
  assert.equal(readStoredTimer(storage, 'timer', { dateKey: DATE }), null);
  assert.equal(storage.getItem('timer'), null);
});

test('timer helpers reject wrong-day state and format long sessions correctly', () => {
  const timer = createTimerState('stretch-10', DATE, 0);
  assert.equal(isTimerForDate(timer, DATE), true);
  assert.equal(isTimerForDate(timer, '2026-08-03'), false);
  assert.equal(getElapsed(timer, 5_000, '2026-08-03'), 0);
  assert.equal(formatTime(65_000), '01:05');
  assert.equal(formatTime(3_661_000), '01:01:01');
});
