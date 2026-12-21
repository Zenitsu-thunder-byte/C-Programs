import { getLocalDateKey } from './utils.js';

export function isTimerForDate(timer, dateKey = getLocalDateKey()) {
  return Boolean(timer && timer.activityId && timer.date === dateKey);
}

export function formatTime(ms) {
  const totalSeconds = Math.max(0, Math.floor(Number(ms || 0) / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return hours > 0
    ? `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
    : `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function getElapsed(timer, now = Date.now(), dateKey = getLocalDateKey()) {
  if (!isTimerForDate(timer, dateKey)) return 0;
  const runningElapsed = timer.status === 'running' && Number.isFinite(Number(timer.startedAt))
    ? Math.max(0, Number(now) - Number(timer.startedAt))
    : 0;
  return Math.max(0, Number(timer.elapsedBeforeStart || 0)) + runningElapsed;
}

export function createTimerState(activityId, dateKey = getLocalDateKey(), now = Date.now()) {
  if (!activityId) return null;
  return {
    activityId,
    status: 'running',
    startedAt: Number(now),
    elapsedBeforeStart: 0,
    lastCheckpointAt: Number(now),
    interrupted: false,
    date: dateKey,
  };
}

export function pauseTimerState(timer, {
  now = Date.now(),
  dateKey = getLocalDateKey(),
  interrupted = false,
} = {}) {
  if (!isTimerForDate(timer, dateKey)) return null;
  if (timer.status !== 'running') return { ...timer, interrupted: Boolean(interrupted || timer.interrupted) };
  const pausedAt = Number(now);
  return {
    ...timer,
    status: 'paused',
    elapsedBeforeStart: getElapsed(timer, pausedAt, dateKey),
    startedAt: null,
    lastCheckpointAt: pausedAt,
    interrupted: Boolean(interrupted),
  };
}

export function resumeTimerState(timer, {
  now = Date.now(),
  dateKey = getLocalDateKey(),
} = {}) {
  if (!isTimerForDate(timer, dateKey)) return null;
  if (timer.status === 'running') return timer;
  const resumedAt = Number(now);
  return {
    ...timer,
    status: 'running',
    startedAt: resumedAt,
    lastCheckpointAt: resumedAt,
    interrupted: false,
  };
}

export function checkpointTimerState(timer, {
  now = Date.now(),
  dateKey = getLocalDateKey(),
} = {}) {
  if (!isTimerForDate(timer, dateKey)) return null;
  if (timer.status !== 'running') return timer;
  const checkpointAt = Number(now);
  return {
    ...timer,
    elapsedBeforeStart: getElapsed(timer, checkpointAt, dateKey),
    startedAt: checkpointAt,
    lastCheckpointAt: checkpointAt,
  };
}

export function readStoredTimer(storage, storageKey, {
  dateKey = getLocalDateKey(),
  now = Date.now(),
} = {}) {
  if (!storage || !storageKey) return null;
  try {
    const value = JSON.parse(storage.getItem(storageKey) || 'null');
    if (!isTimerForDate(value, dateKey)) {
      storage.removeItem(storageKey);
      return null;
    }
    // Restore as paused and include any time accumulated since the most recent
    // checkpoint. This protects honest progress after a crash or forced close.
    return pauseTimerState(value, { now, dateKey, interrupted: value.status === 'running' });
  } catch {
    try { storage.removeItem(storageKey); } catch { /* Storage may be unavailable. */ }
    return null;
  }
}
