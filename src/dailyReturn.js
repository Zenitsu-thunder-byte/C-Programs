import { getLocalDateKey } from './utils.js';

export const DEFAULT_DAILY_RETURN_STATE = {
  lastOpenedAt: 0,
  lastVisitDate: null,
  lastPage: 'today',
  briefDismissedDates: [],
  reflectionDismissedDates: [],
  reflections: {},
};

const KNOWN_PAGES = new Set(['today', 'garden', 'progress', 'profile', 'habits', 'fitness', 'plant', 'harvest']);
const HISTORY_LIMIT = 45;

function uniqueRecentDates(values) {
  return [...new Set((Array.isArray(values) ? values : []).filter(value => /^\d{4}-\d{2}-\d{2}$/.test(String(value))))]
    .sort()
    .slice(-HISTORY_LIMIT);
}

export function normalizeDailyReturnState(value) {
  const source = value && typeof value === 'object' ? value : {};
  const reflections = source.reflections && typeof source.reflections === 'object' && !Array.isArray(source.reflections)
    ? Object.fromEntries(Object.entries(source.reflections)
      .filter(([dateKey, entry]) => /^\d{4}-\d{2}-\d{2}$/.test(dateKey) && entry && typeof entry === 'object')
      .sort(([left], [right]) => left.localeCompare(right))
      .slice(-HISTORY_LIMIT)
      .map(([dateKey, entry]) => [dateKey, {
        mood: ['steady', 'proud', 'tired'].includes(entry.mood) ? entry.mood : 'steady',
        note: String(entry.note || '').trim().slice(0, 160),
        savedAt: Math.max(0, Number(entry.savedAt || 0)),
      }]))
    : {};

  return {
    lastOpenedAt: Math.max(0, Number(source.lastOpenedAt || 0)),
    lastVisitDate: /^\d{4}-\d{2}-\d{2}$/.test(String(source.lastVisitDate || '')) ? source.lastVisitDate : null,
    lastPage: KNOWN_PAGES.has(source.lastPage) ? source.lastPage : 'today',
    briefDismissedDates: uniqueRecentDates(source.briefDismissedDates),
    reflectionDismissedDates: uniqueRecentDates(source.reflectionDismissedDates),
    reflections,
  };
}

function parseLocalDateKey(dateKey) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(dateKey || ''))) return null;
  const [year, month, day] = dateKey.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function getCalendarGapDays(previousDateKey, currentDateKey = getLocalDateKey()) {
  const previous = parseLocalDateKey(previousDateKey);
  const current = parseLocalDateKey(currentDateKey);
  if (!previous || !current) return 0;
  return Math.max(0, Math.round((current.getTime() - previous.getTime()) / 86_400_000));
}

export function createReturnVisitSnapshot(value, { now = Date.now(), currentDateKey = getLocalDateKey(new Date(now)) } = {}) {
  const state = normalizeDailyReturnState(value);
  const gapDays = getCalendarGapDays(state.lastVisitDate, currentDateKey);
  const firstVisitToday = state.lastVisitDate !== currentDateKey;
  const elapsedMs = state.lastOpenedAt > 0 ? Math.max(0, Number(now) - state.lastOpenedAt) : 0;

  return {
    previousPage: state.lastPage,
    gapDays,
    firstVisitToday,
    elapsedMs,
    returningAfterBreak: gapDays >= 2,
  };
}

export function recordDailyOpen(value, { now = Date.now(), currentDateKey = getLocalDateKey(new Date(now)), page = 'today' } = {}) {
  const state = normalizeDailyReturnState(value);
  return {
    ...state,
    lastOpenedAt: Number(now),
    lastVisitDate: currentDateKey,
    lastPage: KNOWN_PAGES.has(page) ? page : 'today',
  };
}

export function dismissDailyBrief(value, dateKey = getLocalDateKey()) {
  const state = normalizeDailyReturnState(value);
  return normalizeDailyReturnState({
    ...state,
    briefDismissedDates: [...state.briefDismissedDates, dateKey],
  });
}

export function dismissEveningReflection(value, dateKey = getLocalDateKey()) {
  const state = normalizeDailyReturnState(value);
  return normalizeDailyReturnState({
    ...state,
    reflectionDismissedDates: [...state.reflectionDismissedDates, dateKey],
  });
}

export function saveEveningReflection(value, { dateKey = getLocalDateKey(), mood = 'steady', note = '', savedAt = Date.now() } = {}) {
  const state = normalizeDailyReturnState(value);
  return normalizeDailyReturnState({
    ...state,
    reflectionDismissedDates: state.reflectionDismissedDates.filter(valueDate => valueDate !== dateKey),
    reflections: {
      ...state.reflections,
      [dateKey]: {
        mood: ['steady', 'proud', 'tired'].includes(mood) ? mood : 'steady',
        note: String(note || '').trim().slice(0, 160),
        savedAt: Number(savedAt),
      },
    },
  });
}

export function shouldShowDailyBrief({ state, visit, dateKey = getLocalDateKey(), enabled = true } = {}) {
  if (!enabled) return false;
  const normalized = normalizeDailyReturnState(state);
  if (normalized.briefDismissedDates.includes(dateKey)) return false;
  return Boolean(visit?.firstVisitToday || visit?.returningAfterBreak || (visit?.previousPage && visit.previousPage !== 'today'));
}

export function shouldOfferEveningReflection({ state, dateKey = getLocalDateKey(), now = Date.now(), completedCount = 0, enabled = true } = {}) {
  if (!enabled || Number(completedCount) <= 0) return false;
  const normalized = normalizeDailyReturnState(state);
  if (normalized.reflections[dateKey] || normalized.reflectionDismissedDates.includes(dateKey)) return false;
  return new Date(now).getHours() >= 18;
}

export function buildDailyReminderCopy({ remainingActivities = [], completedCount = 0, readyToHarvest = 0, waterDrops = 0 } = {}) {
  const remaining = Array.isArray(remainingActivities) ? remainingActivities : [];
  const next = remaining[0];

  if (Number(readyToHarvest) > 0) {
    return {
      title: 'Your garden has something ready 🌿',
      body: `${readyToHarvest} harvest${Number(readyToHarvest) === 1 ? ' is' : 's are'} waiting for you.`,
      target: 'garden',
    };
  }

  if (next) {
    return {
      title: 'One gentle step is enough',
      body: `${next.emoji || '🌱'} ${next.title}${remaining.length > 1 ? ` · ${remaining.length} steps remain today` : ' is your last step today'}.`,
      target: 'today',
    };
  }

  if (Number(completedCount) > 0 && Number(waterDrops) > 0) {
    return {
      title: 'Your daily plan is complete',
      body: `You have ${waterDrops} water drop${Number(waterDrops) === 1 ? '' : 's'} ready for the garden.`,
      target: 'garden',
    };
  }

  return {
    title: 'A quiet Florivow check-in',
    body: 'Choose one small action that feels realistic today.',
    target: 'today',
  };
}
