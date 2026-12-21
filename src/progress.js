import { getLocalDateKey } from './utils.js';
import { PROGRESS_HEATMAP_DAYS } from './productConfig.js';

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function dateKeyFromValue(value) {
  if (!value) return null;
  if (typeof value === 'string' && DATE_KEY_PATTERN.test(value)) return value;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : getLocalDateKey(date);
}

export function getActivityCompletionDates(activity) {
  const dates = new Set(Array.isArray(activity?.completionHistory) ? activity.completionHistory.filter(date => DATE_KEY_PATTERN.test(date)) : []);
  if (DATE_KEY_PATTERN.test(activity?.completedDate || '')) dates.add(activity.completedDate);
  return [...dates].sort();
}

export function getHabitCompletionDates(habit) {
  const dates = new Set(Array.isArray(habit?.completionHistory) ? habit.completionHistory.filter(date => DATE_KEY_PATTERN.test(date)) : []);
  if (DATE_KEY_PATTERN.test(habit?.lastCompletedDate || '')) dates.add(habit.lastCompletedDate);
  return [...dates].sort();
}

export function getWorkoutDate(workout) {
  return dateKeyFromValue(workout?.date || workout?.endedAt || workout?.startedAt || workout?.timestamp);
}

export function getDateSeries(days, endDate = new Date()) {
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(endDate);
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() - (days - 1 - index));
    return {
      date,
      key: getLocalDateKey(date),
      day: new Intl.DateTimeFormat('en-US', { weekday: 'narrow' }).format(date),
      shortDate: new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(date),
    };
  });
}

function countCompletionsOnDate(dateKey, activities, habits) {
  const activityCount = activities.reduce((count, activity) => count + (getActivityCompletionDates(activity).includes(dateKey) ? 1 : 0), 0);
  const habitCount = habits.reduce((count, habit) => count + (getHabitCompletionDates(habit).includes(dateKey) ? 1 : 0), 0);
  return { activityCount, habitCount, total: activityCount + habitCount };
}


function scheduledHabitOpportunities(habit, series) {
  const scheduledDays = Array.isArray(habit?.scheduledDays) && habit.scheduledDays.length
    ? habit.scheduledDays
    : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const weekday = date => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][date.getDay()];
  return series.filter(day => scheduledDays.includes(weekday(day.date))).length;
}

function buildReflectionSeries(days, activities, habits, endDate) {
  return getDateSeries(days, endDate).map(day => ({ ...day, ...countCompletionsOnDate(day.key, activities, habits) }));
}

/**
 * Builds a calm, factual seven-day reflection from saved completion dates.
 * The result deliberately avoids punishment language: quiet days become a
 * recovery cue, while the next focus always points to one manageable action.
 */
export function buildWeeklyReflectionData({ activities = [], habits = [], fitnessData = {}, endDate = new Date() }) {
  const currentEnd = new Date(endDate);
  currentEnd.setHours(12, 0, 0, 0);
  const previousEnd = new Date(currentEnd);
  previousEnd.setDate(previousEnd.getDate() - 7);

  const current = buildReflectionSeries(7, activities, habits, currentEnd);
  const previous = buildReflectionSeries(7, activities, habits, previousEnd);
  const currentKeys = new Set(current.map(day => day.key));

  const totalActions = current.reduce((sum, day) => sum + day.total, 0);
  const previousActions = previous.reduce((sum, day) => sum + day.total, 0);
  const activeDays = current.filter(day => day.total > 0).length;
  const previousActiveDays = previous.filter(day => day.total > 0).length;
  const consistency = Math.round((activeDays / 7) * 100);
  const actionDelta = totalActions - previousActions;

  const bestDay = [...current]
    .filter(day => day.total > 0)
    .sort((a, b) => b.total - a.total || b.date.getTime() - a.date.getTime())[0] || null;

  const habitRows = habits
    .filter(habit => !habit?.archived)
    .map(habit => {
      const completions = getHabitCompletionDates(habit).filter(key => currentKeys.has(key)).length;
      const scheduled = scheduledHabitOpportunities(habit, current);
      return {
        id: habit.id,
        title: habit.title || 'Daily habit',
        emoji: habit.emoji || '🌱',
        completions,
        scheduled,
        rate: scheduled ? Math.min(100, Math.round((completions / scheduled) * 100)) : 0,
      };
    });

  const strongestHabit = [...habitRows]
    .filter(habit => habit.completions > 0)
    .sort((a, b) => b.rate - a.rate || b.completions - a.completions)[0] || null;
  const recoveryHabit = [...habitRows]
    .filter(habit => habit.scheduled >= 2 && habit.rate < 60)
    .sort((a, b) => a.rate - b.rate || b.scheduled - a.scheduled)[0] || null;

  let quietDays = 0;
  for (let index = current.length - 1; index >= 0 && current[index].total === 0; index -= 1) quietDays += 1;

  const workouts = Array.isArray(fitnessData?.workouts) ? fitnessData.workouts : [];
  const verifiedMovement = workouts.filter(workout => (
    workout?.verified === true || workout?.verification === 'provider-verified'
  ) && currentKeys.has(getWorkoutDate(workout))).length;

  let trendDirection = 'steady';
  let trendText = 'Your pace is steady compared with the previous week.';
  if (totalActions === 0) {
    trendDirection = 'starting';
    trendText = 'Nothing is recorded yet this week. One small action today is enough to begin again.';
  } else if (previousActions === 0) {
    trendDirection = 'up';
    trendText = `This is a fresh start: ${totalActions} action${totalActions === 1 ? '' : 's'} across ${activeDays} day${activeDays === 1 ? '' : 's'}.`;
  } else if (actionDelta > 0) {
    trendDirection = 'up';
    trendText = `${actionDelta} more action${actionDelta === 1 ? '' : 's'} than the previous week, with ${activeDays} active day${activeDays === 1 ? '' : 's'}.`;
  } else if (actionDelta < 0) {
    trendDirection = 'down';
    trendText = `A quieter week by ${Math.abs(actionDelta)} action${Math.abs(actionDelta) === 1 ? '' : 's'}. Restarting gently matters more than catching up.`;
  }

  const recovery = quietDays === 0
    ? {
      quietDays,
      title: 'Keep the next step repeatable',
      text: 'You showed up today. Choose a next action small enough to repeat tomorrow.',
    }
    : quietDays === 1
      ? {
        quietDays,
        title: 'One quiet day is normal',
        text: 'Your progress is still here. Return with one easy action instead of trying to make up for yesterday.',
      }
      : {
        quietDays,
        title: `${quietDays} quiet days do not erase your work`,
        text: 'Use a two-minute start or shorten one routine. Momentum returns through a small restart.',
      };

  let focus;
  if (totalActions === 0 || quietDays >= 2) {
    focus = {
      title: 'Begin with one gentle action',
      description: 'Open Today and choose the easiest meaningful step. Finishing one is enough for this restart.',
      label: 'Choose today’s action',
      route: 'today',
    };
  } else if (recoveryHabit) {
    focus = {
      title: `Make “${recoveryHabit.title}” easier`,
      description: `${recoveryHabit.completions} of ${recoveryHabit.scheduled} scheduled opportunities were completed. Shorten it, reduce the frequency, or choose an easier version.`,
      label: 'Adjust this habit',
      route: 'habits',
    };
  } else if (strongestHabit) {
    focus = {
      title: `Protect “${strongestHabit.title}”`,
      description: `It is your strongest routine at ${strongestHabit.rate}%. Keep the next version simple enough to repeat.`,
      label: 'Continue today',
      route: 'today',
    };
  } else {
    focus = {
      title: 'Choose one repeatable anchor',
      description: 'A short morning, study, movement, or evening routine can become the centre of the next week.',
      label: 'Plan one action',
      route: 'today',
    };
  }

  return {
    current,
    previous,
    totalActions,
    previousActions,
    activeDays,
    previousActiveDays,
    consistency,
    actionDelta,
    trendDirection,
    trendText,
    headline: activeDays
      ? `You showed up on ${activeDays} of the last 7 days.`
      : 'This week can begin with one small step.',
    rangeLabel: `${current[0]?.shortDate || ''} – ${current.at(-1)?.shortDate || ''}`,
    bestDay: bestDay ? { key: bestDay.key, label: bestDay.shortDate, total: bestDay.total } : null,
    strongestHabit,
    verifiedMovement,
    recovery,
    focus,
  };
}

function inferInsight({ weekly, categoryCounts, verifiedThisWeek }) {
  const total = weekly.reduce((sum, day) => sum + day.count, 0);
  const activeDays = weekly.filter(day => day.count > 0).length;
  if (total === 0) return 'No actions are recorded for the last seven days yet. Complete one mission or habit today to start a real weekly pattern.';

  const strongestCategory = Object.entries(categoryCounts).sort((a, b) => b[1] - a[1])[0];
  const firstHalf = weekly.slice(0, 3).reduce((sum, day) => sum + day.count, 0);
  const recentHalf = weekly.slice(-3).reduce((sum, day) => sum + day.count, 0);
  const trend = recentHalf > firstHalf ? 'Your pace is improving toward the end of the week.' : recentHalf < firstHalf ? 'Your pace has slowed recently, so one small action tomorrow would protect your momentum.' : 'Your pace has stayed steady across the week.';
  const strength = strongestCategory ? ` ${strongestCategory[0]} is your strongest mission category with ${strongestCategory[1]} completion${strongestCategory[1] === 1 ? '' : 's'}.` : '';
  const movement = verifiedThisWeek === 0 ? ' No verified GPS movement was recorded this week.' : ` You recorded ${verifiedThisWeek} verified GPS workout${verifiedThisWeek === 1 ? '' : 's'}.`;
  return `You completed ${total} action${total === 1 ? '' : 's'} across ${activeDays} of the last 7 days.${strength} ${trend}${movement}`;
}

export function calculateProgressData({ activities = [], habits = [], fitnessData = {}, plots = [], inventory = {} }) {
  const today = getLocalDateKey();
  const activityHistory = activities.map(activity => ({ activity, dates: getActivityCompletionDates(activity) }));
  const habitHistory = habits.map(habit => ({ habit, dates: getHabitCompletionDates(habit) }));

  const recordedActivityCompletions = activityHistory.reduce((sum, item) => sum + item.dates.length, 0);
  const storedActivityCompletions = activities.reduce((sum, activity) => sum + Math.max(0, Number(activity.totalCompletions || 0)), 0);
  const activityCompletions = Math.max(recordedActivityCompletions, storedActivityCompletions);
  const habitCompletions = habitHistory.reduce((sum, item) => sum + item.dates.length, 0);
  const lifetimeActions = activityCompletions + habitCompletions;
  const bestStreak = Math.max(...habits.map(habit => Number(habit.streak || 0)), 0);

  const weekly = getDateSeries(7).map(item => {
    const counts = countCompletionsOnDate(item.key, activities, habits);
    return { ...item, ...counts, count: counts.total, percent: Math.min(100, Math.round((counts.total / 5) * 100)) };
  });
  const heatmap = getDateSeries(PROGRESS_HEATMAP_DAYS).map(item => ({ ...item, ...countCompletionsOnDate(item.key, activities, habits) }));
  const averageConsistency = Math.round(weekly.reduce((sum, day) => sum + day.percent, 0) / weekly.length);
  const activeDays = weekly.filter(day => day.count > 0).length;
  const maxDailyActions = Math.max(...heatmap.map(day => day.total), 0);

  const completedTodayActivities = activityHistory.filter(item => item.dates.includes(today)).map(item => item.activity);
  const activeMinutesToday = completedTodayActivities.reduce((sum, activity) => sum + Math.max(0, Number(activity.actualMinutes ?? activity.duration ?? activity.minutes ?? 0)), 0);

  const workouts = Array.isArray(fitnessData?.workouts) ? fitnessData.workouts : [];
  const verifiedWorkouts = workouts.filter(workout => workout?.verified === true || workout?.verification === 'provider-verified');
  const todayWorkouts = workouts.filter(workout => getWorkoutDate(workout) === today);
  const currentSummaryDate = dateKeyFromValue(fitnessData?.date || fitnessData?.lastSyncedAt);
  const workoutStepsToday = todayWorkouts.reduce((sum, workout) => sum + Math.max(0, Number(workout.steps || 0)), 0);
  const stepsToday = currentSummaryDate === today ? Math.max(workoutStepsToday, Math.max(0, Number(fitnessData.steps || 0))) : workoutStepsToday;
  const weeklyKeys = new Set(weekly.map(day => day.key));
  const verifiedThisWeek = verifiedWorkouts.filter(workout => weeklyKeys.has(getWorkoutDate(workout))).length;

  const categoryCounts = {};
  activityHistory.forEach(({ activity, dates }) => {
    const completionsThisWeek = dates.filter(date => weeklyKeys.has(date)).length;
    if (completionsThisWeek > 0) categoryCounts[activity.category || 'Other'] = (categoryCounts[activity.category || 'Other'] || 0) + completionsThisWeek;
  });

  const totalFruit = Object.values(inventory).reduce((sum, quantity) => sum + Math.max(0, Number(quantity || 0)), 0);
  const plantedPlots = plots.filter(plot => plot.plant).length;
  const xp = activityCompletions * 10 + habitCompletions * 8 + verifiedWorkouts.length * 5 + totalFruit * 2;
  const level = Math.floor(xp / 100) + 1;
  const xpIntoLevel = xp % 100;
  const xpToNext = 100 - xpIntoLevel;

  const learningCompletions = activityHistory.reduce((sum, { activity, dates }) => sum + (activity.category === 'Learning' ? dates.length : 0), 0)
    + habitHistory.reduce((sum, { habit, dates }) => sum + (/read|learn|study|code/i.test(habit.title || '') ? dates.length : 0), 0);

  const badges = [
    { id: 'first-action', emoji: '🌱', title: 'First Sprout', description: 'Completed the first recorded action', earned: lifetimeActions >= 1 },
    { id: 'habit-seven', emoji: '🌿', title: 'Habit Builder', description: 'Logged 7 habit completions', earned: habitCompletions >= 7 },
    { id: 'streak-seven', emoji: '🔥', title: 'On Fire', description: 'Reached a 7-day streak', earned: bestStreak >= 7 },
    { id: 'verified-mover', emoji: '🏃', title: 'Verified Mover', description: 'Finished a verified GPS workout', earned: verifiedWorkouts.length >= 1 },
    { id: 'five-actions', emoji: '🏆', title: 'Five in a Day', description: 'Completed 5 actions in one day', earned: maxDailyActions >= 5 },
    { id: 'harvest', emoji: '🧺', title: 'First Harvest', description: 'Collected the first garden crop', earned: totalFruit >= 1 },
    { id: 'garden-four', emoji: '🌻', title: 'Garden Keeper', description: 'Maintained 4 planted plots', earned: plantedPlots >= 4 },
    { id: 'learning-five', emoji: '📚', title: 'Curious Mind', description: 'Completed 5 learning actions', earned: learningCompletions >= 5 },
  ];

  return {
    today,
    activityCompletions,
    habitCompletions,
    lifetimeActions,
    bestStreak,
    activeMinutesToday,
    stepsToday,
    weekly,
    heatmap,
    averageConsistency,
    activeDays,
    verifiedWorkouts,
    verifiedThisWeek,
    totalFruit,
    plantedPlots,
    xp,
    level,
    xpIntoLevel,
    xpToNext,
    badges,
    earnedBadges: badges.filter(badge => badge.earned),
    insight: inferInsight({ weekly, categoryCounts, verifiedThisWeek }),
  };
}
