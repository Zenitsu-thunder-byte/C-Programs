import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  Award,
  BarChart3,
  BellRing,
  CalendarDays,
  Check,
  ChevronRight,
  Copy,
  Clock3,
  DatabaseBackup,
  Download,
  ExternalLink,
  Eye,
  FileJson,
  Flame,
  Footprints,
  ImagePlus,
  Info,
  KeyRound,
  Leaf,
  Lock,
  LogOut,
  Medal,
  Pencil,
  RotateCcw,
  Settings2,
  ShieldCheck,
  Sparkles,
  Sprout,
  SunMedium,
  MoonStar,
  Target,
  TimerReset,
  Type,
  Trash2,
  TrendingDown,
  TrendingUp,
  Trophy,
  Unplug,
  Waves,
  Upload,
  UserRound,
  Volume2,
  X,
} from 'lucide-react';
import {
  buildWeeklyReflectionData,
  calculateProgressData,
  getActivityCompletionDates,
  getDateSeries,
  getHabitCompletionDates,
  getWorkoutDate,
} from '../progress';
import { GARDEN_ACHIEVEMENTS, GARDEN_LEVELS, getGardenLevelProgress, normalizeGardenGameState } from '../gardenGame.js';
import {
  clearFlorivowStorage,
  downloadFlorivowExport,
  inspectFlorivowBackup,
  playFlorivowSound,
  resizeProfileImage,
  restoreFlorivowBackup,
} from '../profileSettings';
import { changeCloudPassword, deleteCloudAccount, rotateCloudRecoveryKey } from '../cloudAuth';
import { clearSession, createRecoveryKey, rotateLocalRecoveryKey } from '../auth';
import { openLegalDocument } from '../legalLinks.js';
import { DashboardCard, DashboardTopBar, EmptyState, MetricCard as WorkspaceMetricCard, WorkspacePage } from './DashboardUI';

const Card = ({ children, className = '' }) => <DashboardCard className={className}>{children}</DashboardCard>;

const RANGE_OPTIONS = [
  { id: '7', label: '7 days', days: 7 },
  { id: '30', label: '30 days', days: 30 },
  { id: '90', label: '90 days', days: 90 },
  { id: 'all', label: 'All time', days: null },
];

const PROFILE_TABS = [
  { id: 'profile', label: 'Overview', description: 'Identity, Garden level, badges, and account', Icon: UserRound },
  { id: 'preferences', label: 'Preferences', description: 'Reminders, motion, sound, and readability', Icon: Settings2 },
  { id: 'connections', label: 'Connections', description: 'Fitness sources and verification rules', Icon: Activity },
  { id: 'data', label: 'Data & Privacy', description: 'Backups, privacy, and deletion controls', Icon: ShieldCheck },
];

const PROFILE_PROVIDERS = [
  { id: 'strava', name: 'Strava', icon: '🟠', note: 'Prototype workout preview. Real OAuth needs a backend.', type: 'Web preview' },
  { id: 'fitbit', name: 'Fitbit', icon: '⌚', note: 'Prototype activity preview. Real OAuth needs a backend.', type: 'Web preview' },
  { id: 'health-connect', name: 'Health Connect', icon: '❤️', note: 'Requires a native Android app bridge.', type: 'Mobile bridge' },
  { id: 'apple-health', name: 'Apple Health', icon: '🍎', note: 'Requires a native iPhone app bridge.', type: 'Mobile bridge' },
];

const DEFAULT_PROFILE = {
  name: 'Garden Keeper',
  bio: 'Growing one day at a time',
  goal: 'Build a balanced daily routine',
  avatarDataUrl: '',
};

function toDate(key) {
  const date = new Date(`${key}T12:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function dayCode(date) {
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][date.getDay()];
}

function compareValue(current, previous) {
  if (!previous && !current) return { value: 0, label: 'No change', direction: 'flat' };
  if (!previous) return { value: 100, label: 'New activity', direction: 'up' };
  const value = Math.round(((current - previous) / previous) * 100);
  return {
    value: Math.abs(value),
    label: `${Math.abs(value)}% vs previous period`,
    direction: value > 0 ? 'up' : value < 0 ? 'down' : 'flat',
  };
}

function getEarliestRecordedDate(activities, habits, fitnessData) {
  const keys = [];
  activities.forEach(activity => keys.push(...getActivityCompletionDates(activity)));
  habits.forEach(habit => keys.push(...getHabitCompletionDates(habit)));
  (fitnessData?.workouts || []).forEach(workout => {
    const key = getWorkoutDate(workout);
    if (key) keys.push(key);
  });
  const valid = keys.filter(Boolean).sort();
  return valid[0] || null;
}

function getRangeDays(rangeId, activities, habits, fitnessData) {
  const preset = RANGE_OPTIONS.find(option => option.id === rangeId);
  if (preset?.days) return preset.days;
  const earliestKey = getEarliestRecordedDate(activities, habits, fitnessData);
  if (!earliestKey) return 30;
  const earliest = toDate(earliestKey);
  if (!earliest) return 30;
  const difference = Math.floor((new Date().setHours(12, 0, 0, 0) - earliest.getTime()) / 86400000) + 1;
  return Math.min(3650, Math.max(30, difference));
}

function buildRangeDetails({ activities, habits, fitnessData, days, endDate = new Date() }) {
  const series = getDateSeries(days, endDate).map(item => ({ ...item, activities: [], habits: [], workouts: [], total: 0 }));
  const byKey = new Map(series.map(item => [item.key, item]));

  activities.forEach(activity => {
    getActivityCompletionDates(activity).forEach(key => {
      const item = byKey.get(key);
      if (!item) return;
      item.activities.push(activity);
      item.total += 1;
    });
  });

  habits.forEach(habit => {
    getHabitCompletionDates(habit).forEach(key => {
      const item = byKey.get(key);
      if (!item) return;
      item.habits.push(habit);
      item.total += 1;
    });
  });

  (fitnessData?.workouts || []).forEach(workout => {
    const key = getWorkoutDate(workout);
    const item = key ? byKey.get(key) : null;
    if (item) item.workouts.push(workout);
  });

  return series;
}

function previousPeriodEnd(series) {
  const first = series[0]?.date;
  if (!first) return new Date();
  const end = new Date(first);
  end.setDate(end.getDate() - 1);
  return end;
}

function buildChartBuckets(series, desired = 12) {
  if (!series.length) return [];
  const bucketSize = Math.max(1, Math.ceil(series.length / desired));
  const buckets = [];
  for (let index = 0; index < series.length; index += bucketSize) {
    const group = series.slice(index, index + bucketSize);
    const start = group[0];
    const end = group.at(-1);
    buckets.push({
      key: `${start.key}-${end.key}`,
      label: group.length === 1 ? start.shortDate : `${start.shortDate}–${end.shortDate}`,
      shortLabel: group.length === 1 ? start.day : end.shortDate,
      total: group.reduce((sum, day) => sum + day.total, 0),
      activeDays: group.filter(day => day.total > 0).length,
    });
  }
  return buckets;
}

function buildCategoryBreakdown(series) {
  const counts = {};
  series.forEach(day => {
    day.activities.forEach(activity => {
      const category = activity.category || 'Other';
      counts[category] = (counts[category] || 0) + 1;
    });
    day.habits.forEach(habit => {
      const category = habit.category || 'Other';
      counts[category] = (counts[category] || 0) + 1;
    });
  });
  return Object.entries(counts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);
}

function scheduledOpportunities(habit, series) {
  const scheduled = Array.isArray(habit.scheduledDays) && habit.scheduledDays.length
    ? habit.scheduledDays
    : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  return series.filter(item => scheduled.includes(dayCode(item.date))).length;
}

function buildHabitPerformance(habits, currentSeries, previousSeries) {
  const currentKeys = new Set(currentSeries.map(item => item.key));
  const previousKeys = new Set(previousSeries.map(item => item.key));
  return habits.filter(habit => !habit.archived).map(habit => {
    const dates = getHabitCompletionDates(habit);
    const completions = dates.filter(key => currentKeys.has(key)).length;
    const previousCompletions = dates.filter(key => previousKeys.has(key)).length;
    const scheduled = scheduledOpportunities(habit, currentSeries);
    const previousScheduled = scheduledOpportunities(habit, previousSeries);
    const rate = scheduled ? Math.min(100, Math.round((completions / scheduled) * 100)) : 0;
    const previousRate = previousScheduled ? Math.min(100, Math.round((previousCompletions / previousScheduled) * 100)) : 0;
    return {
      ...habit,
      completions,
      scheduled,
      rate,
      previousRate,
      change: rate - previousRate,
    };
  }).sort((a, b) => b.rate - a.rate || b.streak - a.streak);
}

function TrendBadge({ comparison }) {
  const Icon = comparison.direction === 'up' ? TrendingUp : comparison.direction === 'down' ? TrendingDown : Activity;
  return <span className={`progress-trend-badge is-${comparison.direction}`}><Icon size={13} />{comparison.label}</span>;
}

function MetricCard({ Icon, label, value, note, comparison }) {
  return <WorkspaceMetricCard icon={Icon} value={value} label={label} note={note} badge={comparison && <TrendBadge comparison={comparison} />} className="progress-metric-card" />;
}

function RangeControl({ value, onChange }) {
  return <div className="progress-range-control" role="group" aria-label="Progress date range">
    {RANGE_OPTIONS.map(option => <button key={option.id} type="button" className={value === option.id ? 'is-active' : ''} aria-pressed={value === option.id} onClick={() => onChange(option.id)}>{option.label}</button>)}
  </div>;
}

function ProgressHeatmap({ series, selectedKey, onSelect }) {
  const visible = series.slice(-Math.min(series.length, 90));
  const first = visible[0]?.date;
  const leading = first ? (first.getDay() + 6) % 7 : 0;
  const monthLabels = [...new Set(visible.map(day => new Intl.DateTimeFormat('en-US', { month: 'short' }).format(day.date)))];
  return <div className="progress-heatmap-wrap">
    <div className="progress-heatmap-months">{monthLabels.join(' · ') || 'No dated activity yet'}</div>
    <div className="progress-heatmap-weekdays" aria-hidden="true">{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, index) => <span key={`${day}-${index}`}>{day}</span>)}</div>
    <div className="progress-heatmap-grid">
      {Array.from({ length: leading }, (_, index) => <span key={`blank-${index}`} className="is-blank" />)}
      {visible.map(day => {
        const level = day.total >= 4 ? 4 : day.total;
        return <button
          key={day.key}
          type="button"
          className={`progress-heatmap-cell level-${level} ${selectedKey === day.key ? 'is-selected' : ''}`}
          aria-label={`${day.shortDate}: ${day.total} recorded action${day.total === 1 ? '' : 's'}`}
          aria-pressed={selectedKey === day.key}
          onClick={() => onSelect(day.key)}
        ><span>{day.date.getDate()}</span></button>;
      })}
    </div>
    <div className="progress-heatmap-legend" aria-hidden="true"><span>Quiet</span><i className="level-0"/><i className="level-1"/><i className="level-2"/><i className="level-3"/><i className="level-4"/><span>Full day</span></div>
  </div>;
}

function SelectedDayDetails({ day }) {
  if (!day) return <EmptyState compact className="progress-day-empty" icon={CalendarDays} title="Choose a day" description="Select a date to review what was recorded." />;
  const entries = [
    ...day.activities.map(item => ({ type: 'Mission', title: item.title, meta: item.category || 'Activity' })),
    ...day.habits.map(item => ({ type: 'Habit', title: item.title, meta: item.category || 'Routine' })),
    ...day.workouts.map(item => ({ type: item.verified ? 'Verified workout' : 'Workout', title: item.type || item.name || 'Movement session', meta: `${Number(item.distanceKm || 0).toFixed(2)} km · ${Math.round(Number(item.durationMinutes || 0))} min` })),
  ];
  return <div className="progress-day-details" aria-live="polite">
    <div><small>{day.shortDate}</small><strong>{entries.length} saved record{entries.length === 1 ? '' : 's'}</strong></div>
    {entries.length ? <ul>{entries.slice(0, 6).map((entry, index) => <li key={`${entry.type}-${entry.title}-${index}`}><span>{entry.type}</span><div><b>{entry.title}</b><small>{entry.meta}</small></div></li>)}</ul> : <p>No mission or habit completion was saved on this date.</p>}
  </div>;
}

export function EnhancedProgressPage({ habits, activities, fitnessData, plots, inventory, coins, seeds, waterDrops, gardenGame, dailyReturnState = {}, onNavigate }) {
  const [rangeId, setRangeId] = useState('30');
  const [selectedDateKey, setSelectedDateKey] = useState(null);
  const lifetime = useMemo(() => calculateProgressData({ habits, activities, fitnessData, plots, inventory }), [habits, activities, fitnessData, plots, inventory]);
  const gardenState=useMemo(()=>normalizeGardenGameState(gardenGame),[gardenGame]);
  const gardenLevelProgress=getGardenLevelProgress(gardenState.xp);
  const weeklyReflection = useMemo(() => buildWeeklyReflectionData({ activities, habits, fitnessData }), [activities, habits, fitnessData]);
  const rangeDays = useMemo(() => getRangeDays(rangeId, activities, habits, fitnessData), [rangeId, activities, habits, fitnessData]);
  const currentSeries = useMemo(() => buildRangeDetails({ activities, habits, fitnessData, days: rangeDays }), [activities, habits, fitnessData, rangeDays]);
  const previousSeries = useMemo(() => buildRangeDetails({ activities, habits, fitnessData, days: rangeDays, endDate: previousPeriodEnd(currentSeries) }), [activities, habits, fitnessData, rangeDays, currentSeries]);
  const chartBuckets = useMemo(() => buildChartBuckets(currentSeries, rangeId === '7' ? 7 : 12), [currentSeries, rangeId]);
  const categories = useMemo(() => buildCategoryBreakdown(currentSeries), [currentSeries]);
  const habitPerformance = useMemo(() => {
    const rows = buildHabitPerformance(habits, currentSeries, previousSeries);
    return rangeId === 'all' ? rows.map(row => ({ ...row, change: 0 })) : rows;
  }, [habits, currentSeries, previousSeries, rangeId]);

  const currentActions = currentSeries.reduce((sum, day) => sum + day.total, 0);
  const previousActions = previousSeries.reduce((sum, day) => sum + day.total, 0);
  const currentActiveDays = currentSeries.filter(day => day.total > 0).length;
  const previousActiveDays = previousSeries.filter(day => day.total > 0).length;
  const consistency = Math.round((currentActiveDays / Math.max(1, currentSeries.length)) * 100);
  const previousConsistency = Math.round((previousActiveDays / Math.max(1, previousSeries.length)) * 100);
  const rangeKeys = useMemo(() => new Set(currentSeries.map(day => day.key)), [currentSeries]);
  const verifiedMovement = (fitnessData?.workouts || []).filter(workout => (workout?.verified === true || workout?.verification === 'provider-verified') && rangeKeys.has(getWorkoutDate(workout))).length;
  const previousKeys = useMemo(() => new Set(previousSeries.map(day => day.key)), [previousSeries]);
  const previousVerifiedMovement = (fitnessData?.workouts || []).filter(workout => (workout?.verified === true || workout?.verification === 'provider-verified') && previousKeys.has(getWorkoutDate(workout))).length;
  const maxBucket = Math.max(...chartBuckets.map(bucket => bucket.total), 1);
  const selectedDay = currentSeries.find(day => day.key === selectedDateKey) || null;
  const topCategory = categories[0] || null;
  const fruitCount = Object.values(inventory).reduce((sum, quantity) => sum + Math.max(0, Number(quantity || 0)), 0);
  const rangeLabel = RANGE_OPTIONS.find(option => option.id === rangeId)?.label || 'Selected range';
  const recentReflections = useMemo(() => Object.entries(dailyReturnState?.reflections || {})
    .sort(([left], [right]) => right.localeCompare(left))
    .slice(0, 3)
    .map(([dateKey, entry]) => ({
      dateKey,
      dateLabel: new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(new Date(`${dateKey}T12:00:00`)),
      mood: entry?.mood || 'steady',
      note: String(entry?.note || '').trim(),
    })), [dailyReturnState?.reflections]);
  const allSeries=useMemo(()=>buildRangeDetails({activities,habits,fitnessData,days:getRangeDays('all',activities,habits,fitnessData)}),[activities,habits,fitnessData]);
  const personalRecords=useMemo(()=>{
    const bestDay=[...allSeries].filter(day=>day.total>0).sort((a,b)=>b.total-a.total||b.date-a.date)[0]||null;
    const completedMissions=activities.filter(activity=>getActivityCompletionDates(activity).length>0);
    const longestFocus=completedMissions.reduce((best,activity)=>Math.max(best,Number(activity.actualMinutes||activity.duration||0)),0);
    const verifiedWorkouts=(fitnessData?.workouts||[]).filter(workout=>workout?.verified===true||workout?.verification==='provider-verified');
    const longestDistance=verifiedWorkouts.reduce((best,workout)=>Math.max(best,Number(workout.distanceKm||0)),0);
    const mostRepeated=[...habits].filter(habit=>!habit.archived).map(habit=>({title:habit.title||'Daily habit',count:getHabitCompletionDates(habit).length})).sort((a,b)=>b.count-a.count)[0]||null;
    return {bestDay,longestFocus,longestDistance,mostRepeated};
  },[activities,allSeries,fitnessData?.workouts,habits]);

  const hasProgressData = lifetime.lifetimeActions > 0 || verifiedMovement > 0 || fruitCount > 0 || recentReflections.length > 0 || gardenState.xp > 0;

  useEffect(() => {
    if(selectedDateKey&&rangeKeys.has(selectedDateKey))return;
    const latest=[...currentSeries].reverse().find(day=>day.total>0)||currentSeries.at(-1)||null;
    setSelectedDateKey(latest?.key||null);
  }, [currentSeries,rangeKeys,selectedDateKey]);

  return <>
    <DashboardTopBar
      eyebrow="Reflection"
      title="Growth Journal"
      subtitle="See what is working, notice where life became quieter, and choose one manageable focus for what comes next."
      coins={coins}
      seeds={seeds}
      waterDrops={waterDrops}
      action={<RangeControl value={rangeId} onChange={setRangeId} />}
    />
    <WorkspacePage className="progress-page space-y-6 p-5 md:p-10">
      {!hasProgressData ? <Card className="progress-first-step">
        <EmptyState icon={Sprout} title="Complete one action to begin your journal" description="Florivow will turn your completed missions and habits into a weekly reflection after the first real action is saved." actionLabel="Choose today’s action" onAction={()=>onNavigate?.('today')} />
        <div className="progress-first-step__links"><button type="button" onClick={()=>onNavigate?.('habits')}>Create a habit</button><button type="button" onClick={()=>onNavigate?.('garden')}>Open Garden</button></div>
      </Card> : <>
      <section className="progress-weekly-reflection" aria-labelledby="weekly-reflection-title">
        <Card className="progress-reflection-overview">
          <div className="progress-reflection-heading">
            <div><p className="lumora-kicker">Weekly reflection</p><h2 id="weekly-reflection-title">{weeklyReflection.headline}</h2></div>
            <span>{weeklyReflection.rangeLabel}</span>
          </div>
          <p className={`progress-reflection-trend is-${weeklyReflection.trendDirection}`}>{weeklyReflection.trendText}</p>
          <div className="progress-reflection-details">
            <article>
              <span><CalendarDays size={18} /></span>
              <div><small>Best day</small><b>{weeklyReflection.bestDay ? weeklyReflection.bestDay.label : 'Still ahead'}</b><p>{weeklyReflection.bestDay ? `${weeklyReflection.bestDay.total} completed action${weeklyReflection.bestDay.total === 1 ? '' : 's'}` : 'Your first action will reveal it.'}</p></div>
            </article>
            <article>
              <span><Target size={18} /></span>
              <div><small>Strongest habit</small><b>{weeklyReflection.strongestHabit ? weeklyReflection.strongestHabit.title : 'Not enough data yet'}</b><p>{weeklyReflection.strongestHabit ? `${weeklyReflection.strongestHabit.completions}/${weeklyReflection.strongestHabit.scheduled} scheduled days · ${weeklyReflection.strongestHabit.rate}%` : 'Repeat one habit to begin a pattern.'}</p></div>
            </article>
            <article>
              <span><RotateCcw size={18} /></span>
              <div><small>Recovery cue</small><b>{weeklyReflection.recovery.title}</b><p>{weeklyReflection.recovery.text}</p></div>
            </article>
          </div>
        </Card>

        <Card className="progress-reflection-focus">
          <span className="progress-reflection-focus-icon"><Sparkles size={22} /></span>
          <p className="lumora-kicker">One focus for next week</p>
          <h2>{weeklyReflection.focus.title}</h2>
          <p>{weeklyReflection.focus.description}</p>
          <div className="progress-reflection-focus-meta">
            <span>{weeklyReflection.consistency}% weekly rhythm</span>
            <span>{weeklyReflection.verifiedMovement} verified workout{weeklyReflection.verifiedMovement === 1 ? '' : 's'}</span>
          </div>
          <button type="button" onClick={() => onNavigate?.(weeklyReflection.focus.route)}>{weeklyReflection.focus.label}<ChevronRight size={17} /></button>
        </Card>
      </section>

      <section className="progress-metric-grid" aria-label="Progress summary">
        <MetricCard Icon={Target} label="Recorded actions" value={currentActions} note={`${lifetime.lifetimeActions} lifetime actions`} comparison={rangeId === 'all' ? null : compareValue(currentActions, previousActions)} />
        <MetricCard Icon={CalendarDays} label="Days showing up" value={`${currentActiveDays}/${currentSeries.length}`} note={`${consistency}% of days in this range`} comparison={rangeId === 'all' ? null : compareValue(currentActiveDays, previousActiveDays)} />
        <MetricCard Icon={BarChart3} label="Consistency" value={`${consistency}%`} note="Days containing at least one saved action" comparison={rangeId === 'all' ? null : compareValue(consistency, previousConsistency)} />
        <MetricCard Icon={Footprints} label="Verified movement" value={verifiedMovement} note="GPS or provider-verified workouts" comparison={rangeId === 'all' ? null : compareValue(verifiedMovement, previousVerifiedMovement)} />
      </section>

      <section className="progress-depth-grid">
        <Card className="progress-garden-journey">
          <div className="progress-card-heading"><div><p className="lumora-kicker">Garden XP journey</p><h2>{gardenLevelProgress.current.title}</h2><p>Every planted seed, watering, and harvest moves this living record forward.</p></div><span>Level {gardenLevelProgress.current.level}</span></div>
          <div className="progress-garden-level"><div><strong>{gardenState.xp}<small> total XP</small></strong><span>{gardenLevelProgress.next?`${gardenLevelProgress.remaining} XP to ${gardenLevelProgress.next.title}`:'Maximum garden level reached'}</span></div><i><em style={{width:`${gardenLevelProgress.percent}%`}}/></i></div>
          <div className="progress-garden-stats"><span><Waves size={17}/><b>{gardenState.totalWaterings}</b><small>waterings</small></span><span><Leaf size={17}/><b>{gardenState.totalCollected}</b><small>items collected</small></span><span><Sprout size={17}/><b>{gardenState.discoveredSeedIds.length}</b><small>plants discovered</small></span><span><Medal size={17}/><b>{gardenState.unlockedAchievementIds.length}</b><small>badges earned</small></span></div>
          <div className="progress-level-path" aria-label={`Garden level ${gardenLevelProgress.current.level} of ${GARDEN_LEVELS.length}`}>{GARDEN_LEVELS.map(level=><span key={level.level} className={level.level<gardenLevelProgress.current.level?'is-complete':level.level===gardenLevelProgress.current.level?'is-current':''}><i>{level.level<gardenLevelProgress.current.level?<Check size={13}/>:level.level}</i><small>{level.title}</small></span>)}</div>
          <div className="progress-garden-actions"><button type="button" onClick={()=>onNavigate?.('garden')}><Sprout size={16}/>Open Garden</button><button type="button" onClick={()=>onNavigate?.('collection')}><Leaf size={16}/>View collection</button></div>
        </Card>

        <Card className="progress-personal-records">
          <div className="progress-card-heading"><div><p className="lumora-kicker">Personal records</p><h2>Your strongest moments</h2><p>All-time records are calculated only from actions Florivow has actually saved.</p></div><Trophy size={22}/></div>
          <div className="progress-record-grid">
            <article><span><CalendarDays size={18}/></span><div><small>Most active day</small><b>{personalRecords.bestDay?personalRecords.bestDay.shortDate:'Still ahead'}</b><p>{personalRecords.bestDay?`${personalRecords.bestDay.total} saved actions`:'Complete one action to set it.'}</p></div></article>
            <article><span><Flame size={18}/></span><div><small>Longest habit streak</small><b>{lifetime.bestStreak} day{lifetime.bestStreak===1?'':'s'}</b><p>{lifetime.bestStreak?'Your best uninterrupted rhythm.':'A first streak begins today.'}</p></div></article>
            <article><span><TimerReset size={18}/></span><div><small>Longest focus</small><b>{personalRecords.longestFocus?`${personalRecords.longestFocus} min`:'Not recorded'}</b><p>{personalRecords.mostRepeated?`${personalRecords.mostRepeated.title} leads with ${personalRecords.mostRepeated.count} completions.`:'Finish a timed mission to set it.'}</p></div></article>
            <article><span><Footprints size={18}/></span><div><small>Longest verified distance</small><b>{personalRecords.longestDistance?`${personalRecords.longestDistance.toFixed(2)} km`:'Not recorded'}</b><p>{personalRecords.longestDistance?'Only verified movement counts.':'Complete a verified run to set it.'}</p></div></article>
          </div>
        </Card>
      </section>

      <section className="progress-main-grid">
        <Card className="progress-chart-card">
          <div className="progress-card-heading"><div><p className="lumora-kicker">Activity trend</p><h2>When you showed up</h2><p>Bars group recorded mission and habit completions across the selected range.</p></div><span>{currentActiveDays} active days</span></div>
          <div className="progress-bar-chart" role="img" aria-label={`Activity chart for ${rangeLabel}`}>
            {chartBuckets.map((bucket, index) => <div key={bucket.key} className="progress-bar-column"><b>{bucket.total}</b><div><motion.i initial={{ height: 0 }} animate={{ height: bucket.total ? `${Math.max(5, (bucket.total / maxBucket) * 100)}%` : '3px' }} transition={{ delay: index * .035 }} /></div><span title={bucket.label}>{bucket.shortLabel}</span></div>)}
          </div>
          <ul className="sr-only">{chartBuckets.map(bucket=><li key={bucket.key}>{bucket.label}: {bucket.total} completed action{bucket.total===1?'':'s'} across {bucket.activeDays} active day{bucket.activeDays===1?'':'s'}.</li>)}</ul>
        </Card>

        <Card className="progress-heatmap-card">
          <div className="progress-card-heading"><div><p className="lumora-kicker">Calendar map</p><h2>Tap any date</h2><p>Showing the most recent {Math.min(currentSeries.length, 90)} days in this range.</p></div></div>
          <ProgressHeatmap series={currentSeries} selectedKey={selectedDateKey} onSelect={setSelectedDateKey} />
          <SelectedDayDetails day={selectedDay} />
        </Card>
      </section>

      <section className="progress-secondary-grid">
        <Card className="progress-category-card">
          <div className="progress-card-heading"><div><p className="lumora-kicker">Category balance</p><h2>Where your effort went</h2></div></div>
          {categories.length ? <div className="progress-category-list">{categories.map(item => <div key={item.name}><div><b>{item.name}</b><span>{item.count} action{item.count === 1 ? '' : 's'}</span></div><div><i style={{ width: `${Math.max(4, (item.count / categories[0].count) * 100)}%` }} /></div></div>)}</div> : <div className="progress-empty-state"><Leaf size={24} /><p>Complete a mission or habit to reveal your category balance.</p></div>}
        </Card>

        <Card className="progress-insight-card">
          <Sparkles size={24} /><p className="lumora-kicker">Range insight</p><h2>{topCategory ? `${topCategory.name} is carrying your momentum.` : 'One small action is enough to begin.'}</h2><p>{currentActions ? `You recorded ${currentActions} actions across ${currentActiveDays} days. ${consistency >= 70 ? 'Your rhythm is strong—protect it with manageable goals.' : consistency >= 35 ? 'The pattern is forming; focus on one repeatable anchor.' : 'Reduce the plan to one action you can repeat tomorrow.'}` : lifetime.insight}</p>
        </Card>
        <Card className="progress-evening-notes">
          <div className="progress-card-heading"><div><p className="lumora-kicker">Evening notes</p><h2>How recent days felt</h2><p>Optional reflections saved from Today stay private inside your garden data.</p></div><MoonStar size={22}/></div>
          {recentReflections.length ? <div className="progress-evening-notes__list">{recentReflections.map(entry => <article key={entry.dateKey}><span aria-hidden="true">{entry.mood === 'proud' ? '🌤️' : entry.mood === 'tired' ? '🌙' : '🌿'}</span><div><small>{entry.dateLabel} · {entry.mood}</small><p>{entry.note || 'No sentence added—just a feeling saved for the day.'}</p></div></article>)}</div> : <div className="progress-empty-state"><MoonStar size={24}/><p>Your optional evening reflections will appear here after you save one.</p></div>}
        </Card>
      </section>

      <Card className="progress-habits-card">
        <div className="progress-card-heading"><div><p className="lumora-kicker">Scheduled habits</p><h2>Completion against opportunity</h2><p>Each percentage compares completed days with the days that habit was actually scheduled.</p></div><Target size={22} /></div>
        <div className="progress-habit-table">
          {habitPerformance.length ? habitPerformance.map(habit => <article key={habit.id}>
            <div className="progress-habit-name"><span>{habit.emoji || '🌱'}</span><div><b>{habit.title}</b><small>{habit.category || 'Routine'} · 🔥 {habit.streak || 0} day streak</small></div></div>
            <div className="progress-habit-score"><strong>{habit.completions}/{habit.scheduled}</strong><small>completed / scheduled</small></div>
            <div className="progress-habit-rate"><div><i style={{ width: `${habit.rate}%` }} /></div><span>{habit.rate}%</span></div>
            <span className={`progress-habit-change ${habit.change > 0 ? 'is-up' : habit.change < 0 ? 'is-down' : ''}`}>{habit.change > 0 ? '+' : ''}{habit.change}%</span>
          </article>) : <div className="progress-empty-state"><Target size={24} /><p>Create a scheduled habit to see completion quality here.</p></div>}
        </div>
      </Card>

      <section className="progress-achievement-grid">
        <Card className="progress-milestone-card"><Award size={23} /><div><p className="lumora-kicker">Garden milestones</p><h2>Your garden journey</h2></div><div className="progress-milestone-list">{[
          [lifetime.plantedPlots >= 4, `Plant 4 garden plots (${lifetime.plantedPlots}/4)`],
          [fruitCount >= 10, `Harvest 10 items (${Math.min(fruitCount, 10)}/10)`],
          [lifetime.bestStreak >= 14, `Reach a 14-day streak (${Math.min(lifetime.bestStreak, 14)}/14)`],
          [lifetime.verifiedWorkouts.length >= 1, `Complete a verified GPS workout (${lifetime.verifiedWorkouts.length})`],
        ].map(([done, label]) => <div key={label}><span className={done ? 'is-done' : ''}>{done ? <Check size={15} /> : <Lock size={14} />}</span><b>{label}</b></div>)}</div></Card>
        <Card className="progress-badges-card"><Medal size={23} /><div><p className="lumora-kicker">Earned badges</p><h2>{lifetime.earnedBadges.length}/{lifetime.badges.length} unlocked</h2></div>{lifetime.earnedBadges.length ? <div className="progress-badge-grid">{lifetime.earnedBadges.slice(-6).reverse().map(badge => <article key={badge.id}><span>{badge.emoji}</span><div><b>{badge.title}</b><small>{badge.description}</small></div></article>)}</div> : <div className="progress-empty-state"><span className="text-3xl">🌱</span><p>Complete your first action to earn a badge.</p></div>}</Card>
      </section>
      </>}
    </WorkspacePage>
  </>;
}

function ProfileAvatar({ profile, size = 'large', className = '' }) {
  const dimensions = size === 'small' ? 'h-11 w-11 rounded-2xl' : 'h-32 w-32 rounded-[28px]';
  return <div className={`profile-avatar grid shrink-0 place-items-center overflow-hidden font-black ${dimensions} ${className}`}>
    {profile.avatarDataUrl
      ? <img src={profile.avatarDataUrl} alt={`${profile.name} profile`} className="h-full w-full object-cover" />
      : <span className={size === 'small' ? 'text-lg' : 'text-5xl'}>{profile.name?.trim()?.charAt(0)?.toUpperCase() || 'G'}</span>}
  </div>;
}

function AccessibleModal({ children, onClose, labelledBy, describedBy, className = '' }) {
  const panelRef = useRef(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => { onCloseRef.current = onClose; }, [onClose]);
  useEffect(() => {
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    const focusables = () => [...(panelRef.current?.querySelectorAll('button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [href], [tabindex]:not([tabindex="-1"])') || [])];
    const frame = window.requestAnimationFrame(() => focusables()[0]?.focus());
    const onKeyDown = event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = focusables();
      if (!items.length) return;
      const first = items[0];
      const last = items.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
    };
  }, []);

  return <motion.div className="dashboard-modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}>
    <motion.section ref={panelRef} role="dialog" aria-modal="true" aria-labelledby={labelledBy} aria-describedby={describedBy} tabIndex={-1} className={`profile-modal ${className}`} initial={{ y: 24, scale: .985 }} animate={{ y: 0, scale: 1 }} exit={{ y: 18, scale: .985 }} onMouseDown={event => event.stopPropagation()}>{children}</motion.section>
  </motion.div>;
}

function ToggleRow({ checked, onChange, Icon, title, description, disabled = false }) {
  return <button type="button" role="switch" aria-checked={checked} disabled={disabled} onClick={onChange} className="profile-toggle-row">
    <span className="profile-setting-icon"><Icon size={18} /></span><span><b>{title}</b><small>{description}</small></span><i className={checked ? 'is-on' : ''}><span /></i>
  </button>;
}

export function EnhancedProfilePage({
  coins,
  seeds,
  waterDrops,
  habits,
  activities,
  fitnessData,
  plots,
  inventory,
  gardenGame,
  session,
  onLogout,
  onNavigate,
  prefs,
  setPrefs,
  fitnessConnections,
  setFitnessConnections,
  profile,
  setProfile,
}) {
  const [activeTab, setActiveTab] = useState(() => {
    try {
      const requested = window.sessionStorage.getItem('florivow-profile-tab');
      window.sessionStorage.removeItem('florivow-profile-tab');
      return PROFILE_TABS.some(tab => tab.id === requested) ? requested : 'profile';
    } catch { return 'profile'; }
  });
  const [draft, setDraft] = useState(profile);
  const [editing, setEditing] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletePhrase, setDeletePhrase] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [passwordChanging, setPasswordChanging] = useState(false);
  const [passwordDraft, setPasswordDraft] = useState({ currentPassword: '', nextPassword: '', confirmPassword: '' });
  const [recoveryKeyOpen, setRecoveryKeyOpen] = useState(false);
  const [recoveryKeyCreating, setRecoveryKeyCreating] = useState(false);
  const [recoveryKeyPassword, setRecoveryKeyPassword] = useState('');
  const [newRecoveryKey, setNewRecoveryKey] = useState('');
  const [notice, setNotice] = useState(null);
  const [processingImage, setProcessingImage] = useState(false);
  const [restorePreview, setRestorePreview] = useState(null);
  const [restoring, setRestoring] = useState(false);
  const avatarInputRef = useRef(null);
  const backupInputRef = useRef(null);
  const tabRefs = useRef([]);
  const progress = useMemo(() => calculateProgressData({ habits, activities, fitnessData, plots, inventory }), [habits, activities, fitnessData, plots, inventory]);
  const gardenState = useMemo(() => normalizeGardenGameState(gardenGame), [gardenGame]);
  const gardenLevelProgress = getGardenLevelProgress(gardenState.xp);
  const unlockedGardenAchievements = GARDEN_ACHIEVEMENTS.filter(achievement => gardenState.unlockedAchievementIds.includes(achievement.id) || achievement.test(gardenState));
  const activePreferenceCount = ['reminders', 'dailyBrief', 'eveningReflection', 'sound', 'reducedMotion', 'reducedTransparency', 'comfortableText', 'highContrast'].filter(key => prefs[key]).length;
  const joinedTimestamp = Number(session?.accountCreatedAt || session?.signedInAt || Date.now());
  const joinedLabel = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(new Date(joinedTimestamp));
  const connectedCount = Object.values(fitnessConnections || {}).filter(Boolean).length;
  const notificationStatus = typeof Notification === 'undefined' ? 'unsupported' : Notification.permission;

  const showNotice = (type, message) => {
    setNotice({ type, message });
    window.setTimeout(() => setNotice(current => current?.message === message ? null : current), 4500);
  };

  const openEditor = () => {
    setDraft(profile);
    setEditing(true);
  };

  const selectProfileTab = (tabId, focus = false) => {
    const tabIndex = PROFILE_TABS.findIndex(tab => tab.id === tabId);
    if (tabIndex < 0) return;
    setActiveTab(tabId);
    if (focus) window.requestAnimationFrame(() => tabRefs.current[tabIndex]?.focus());
  };

  const handleTabKeyDown = (event, index) => {
    let nextIndex = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') nextIndex = (index + 1) % PROFILE_TABS.length;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') nextIndex = (index - 1 + PROFILE_TABS.length) % PROFILE_TABS.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = PROFILE_TABS.length - 1;
    if (nextIndex === null) return;
    event.preventDefault();
    selectProfileTab(PROFILE_TABS[nextIndex].id, true);
  };

  const saveProfile = () => {
    const next = {
      ...DEFAULT_PROFILE,
      ...draft,
      name: String(draft.name || '').trim() || DEFAULT_PROFILE.name,
      bio: String(draft.bio || '').trim() || DEFAULT_PROFILE.bio,
      goal: String(draft.goal || '').trim() || DEFAULT_PROFILE.goal,
    };
    setProfile(next);
    setEditing(false);
    showNotice('success', 'Profile changes saved.');
    if (prefs.sound) playFlorivowSound('success');
  };

  const handleAvatarFile = async event => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setProcessingImage(true);
    try {
      const avatarDataUrl = await resizeProfileImage(file);
      setDraft(current => ({ ...current, avatarDataUrl }));
    } catch (error) {
      showNotice('error', error instanceof Error ? error.message : 'The image could not be processed.');
    } finally {
      setProcessingImage(false);
    }
  };

  const togglePreference = async key => {
    if (key === 'reminders' && !prefs.reminders) {
      if (typeof Notification === 'undefined') {
        showNotice('error', 'This browser does not support notifications.');
        return;
      }
      let permission = Notification.permission;
      if (permission === 'default') permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        showNotice('error', 'Notification permission was not granted, so reminders remain off.');
        return;
      }
    }
    const nextValue = !prefs[key];
    setPrefs(current => ({ ...current, [key]: nextValue }));
    if (key === 'sound' && nextValue) playFlorivowSound('success');
  };

  const exportData = () => {
    try {
      downloadFlorivowExport(session);
      showNotice('success', 'Your safe JSON backup was downloaded. Passwords and session tokens were excluded.');
      if (prefs.sound) playFlorivowSound('success');
    } catch {
      showNotice('error', 'The backup could not be created in this browser.');
    }
  };

  const chooseBackup = async event => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      showNotice('error', 'Choose a Florivow backup smaller than 8 MB.');
      return;
    }
    try {
      const payload = JSON.parse(await file.text());
      const inspection = inspectFlorivowBackup(payload);
      setRestorePreview({ payload, inspection, filename: file.name });
    } catch (error) {
      showNotice('error', error instanceof Error ? error.message : 'The selected backup could not be read.');
    }
  };

  const restoreBackup = () => {
    if (!restorePreview) return;
    setRestoring(true);
    try {
      restoreFlorivowBackup(restorePreview.payload, session);
      window.setTimeout(() => window.location.reload(), 250);
    } catch (error) {
      setRestoring(false);
      setRestorePreview(null);
      showNotice('error', error instanceof Error ? error.message : 'The backup could not be restored.');
    }
  };

  const disconnectAll = () => {
    setFitnessConnections({});
    showNotice('success', 'All fitness previews were disconnected. Existing history was kept.');
  };
  const changePassword = async event => {
    event.preventDefault();
    if (!session?.cloud || passwordChanging) return;
    if (passwordDraft.nextPassword.length < 8 || !/[A-Z]/.test(passwordDraft.nextPassword) || !/\d/.test(passwordDraft.nextPassword)) {
      showNotice('error', 'Use at least 8 characters with one uppercase letter and one number.');
      return;
    }
    if (passwordDraft.nextPassword !== passwordDraft.confirmPassword) {
      showNotice('error', 'The new passwords do not match.');
      return;
    }
    setPasswordChanging(true);
    try {
      await changeCloudPassword(session, passwordDraft);
      setPasswordOpen(false);
      setPasswordDraft({ currentPassword: '', nextPassword: '', confirmPassword: '' });
      showNotice('success', 'Password changed. Other signed-in devices were revoked.');
    } catch (error) {
      showNotice('error', error?.message || 'The password could not be changed.');
    } finally {
      setPasswordChanging(false);
    }
  };

  const createNewRecoveryKey = async event => {
    event.preventDefault();
    if (session?.demo || recoveryKeyCreating || !recoveryKeyPassword) return;
    setRecoveryKeyCreating(true);
    try {
      let recoveryKey = '';
      if (session?.cloud) {
        const result = await rotateCloudRecoveryKey(session, recoveryKeyPassword);
        recoveryKey = result.recoveryKey;
      } else {
        recoveryKey = createRecoveryKey();
        await rotateLocalRecoveryKey({ currentPassword: recoveryKeyPassword, nextRecoveryKey: recoveryKey });
      }
      setNewRecoveryKey(recoveryKey);
      setRecoveryKeyPassword('');
      showNotice('success', 'A new recovery key was created. The previous key no longer works.');
    } catch (error) {
      const message = error?.code === 'INVALID_CREDENTIALS'
        ? 'The current password is incorrect.'
        : error?.code === 'SECURE_CRYPTO_UNAVAILABLE' || error?.code === 'SECURE_RANDOM_UNAVAILABLE'
          ? 'Secure browser cryptography is unavailable. Open Florivow through HTTPS or localhost.'
          : error?.message || 'The recovery key could not be created.';
      showNotice('error', message);
    } finally {
      setRecoveryKeyCreating(false);
    }
  };

  const copyRecoveryKey = async () => {
    try {
      await navigator.clipboard.writeText(newRecoveryKey);
      showNotice('success', 'Recovery key copied.');
    } catch {
      showNotice('error', 'Copy failed. Select the key and copy it manually.');
    }
  };

  const deleteAllData = async () => {
    if (deletePhrase !== 'DELETE' || deletingAccount) return;
    setDeletingAccount(true);
    try {
      if (session?.cloud) {
        if (!deletePassword) {
          showNotice('error', 'Enter your password to delete the cloud account.');
          return;
        }
        await deleteCloudAccount(session, deletePassword);
      }
      clearFlorivowStorage(session);
      clearSession();
      window.location.assign('/');
    } catch (error) {
      showNotice('error', error?.message || 'The account could not be deleted.');
    } finally {
      setDeletingAccount(false);
    }
  };

  return <>
    <DashboardTopBar
      eyebrow="Account"
      title="Gardener Profile"
      subtitle="Identity, preferences, activity connections, local backups, and privacy—organised into clear sections."
      coins={coins}
      seeds={seeds}
      waterDrops={waterDrops}
      action={activeTab === 'profile' ? <button type="button" onClick={openEditor} className="lumora-primary-button"><Pencil size={16} /> Edit profile</button> : null}
    />
    <WorkspacePage className="profile-page max-w-[1350px] space-y-6 p-5 md:p-10">
      {notice && <div role="status" className={`profile-notice is-${notice.type}`}>{notice.message}</div>}

      {activeTab === 'profile' && <Card className="profile-identity-card">
        <div className="profile-identity-art" aria-hidden="true"><span /><i /><b /></div>
        <div className="profile-identity-content">
          <ProfileAvatar profile={profile} className="profile-identity-avatar" />
          <div className="profile-identity-copy"><p className="lumora-kicker">Garden keeper</p><h2>{profile.name}</h2><p>{profile.bio}</p><div><span>Joined {joinedLabel}</span><span>{progress.lifetimeActions} recorded actions</span><span>{prefs.private ? 'Private profile' : 'Sharing allowed'}</span></div></div>
          <div className="profile-hero-status">
            <div className="profile-level-badge"><span>Lv {gardenLevelProgress.current.level}</span><div><small>Garden title</small><strong>{gardenLevelProgress.current.title}</strong></div></div>
            <div className="profile-hero-xp"><span><b>{gardenState.xp} XP</b><small>{gardenLevelProgress.next ? `${gardenLevelProgress.remaining} XP to ${gardenLevelProgress.next.title}` : 'Highest level reached'}</small></span><div role="progressbar" aria-label="Garden level progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow={gardenLevelProgress.percent}><i style={{ width: `${gardenLevelProgress.percent}%` }} /></div></div>
            <div className="profile-goal"><small>Primary goal</small><strong>{profile.goal}</strong></div>
          </div>
        </div>
      </Card>}

      <nav className="profile-tabs" aria-label="Profile settings sections" role="tablist">
        {PROFILE_TABS.map((tab, index) => <button type="button" key={tab.id} ref={node => { tabRefs.current[index] = node; }} id={`profile-tab-${tab.id}`} role="tab" tabIndex={activeTab === tab.id ? 0 : -1} aria-selected={activeTab === tab.id} aria-controls={`profile-panel-${tab.id}`} className={activeTab === tab.id ? 'is-active' : ''} onKeyDown={event => handleTabKeyDown(event, index)} onClick={() => selectProfileTab(tab.id)}><span className="profile-tab-icon"><tab.Icon size={19} /></span><span><b>{tab.label}</b><small>{tab.description}</small></span><ChevronRight size={17} /></button>)}
      </nav>

      {activeTab === 'profile' && <section id="profile-panel-profile" role="tabpanel" aria-labelledby="profile-tab-profile" className="profile-tab-grid is-account-only profile-overview-grid">
        <Card className="profile-section-card profile-garden-story-card">
          <div className="profile-card-heading"><div><p className="lumora-kicker">Living Garden</p><h2>Your growing story</h2><p>Every completed ritual strengthens the same garden you care for.</p></div><Sprout size={22} /></div>
          <div className="profile-garden-level-row"><span>Lv {gardenLevelProgress.current.level}</span><div><small>Current title</small><b>{gardenLevelProgress.current.title}</b><p>{gardenLevelProgress.next ? `${gardenLevelProgress.remaining} XP until ${gardenLevelProgress.next.title}` : 'Every garden level is unlocked.'}</p></div></div>
          <div className="profile-garden-progress" role="progressbar" aria-label={`${gardenLevelProgress.current.title} level progress`} aria-valuemin="0" aria-valuemax="100" aria-valuenow={gardenLevelProgress.percent}><i style={{ width: `${gardenLevelProgress.percent}%` }} /></div>
          <div className="profile-garden-stat-grid">
            <span><Waves size={18} /><b>{gardenState.totalWaterings}</b><small>Waterings</small></span>
            <span><Leaf size={18} /><b>{gardenState.totalCollected}</b><small>Collected</small></span>
            <span><Sparkles size={18} /><b>{gardenState.discoveredSeedIds.length}</b><small>Discovered</small></span>
            <span><Flame size={18} /><b>{gardenState.dailyStreak}</b><small>Day streak</small></span>
          </div>
          <button type="button" className="profile-card-action" onClick={() => onNavigate?.('garden')}>Open my garden <ChevronRight size={17} /></button>
        </Card>

        <Card className="profile-section-card profile-achievement-shelf">
          <div className="profile-card-heading"><div><p className="lumora-kicker">Achievement shelf</p><h2>{unlockedGardenAchievements.length}/{GARDEN_ACHIEVEMENTS.length} garden badges</h2><p>Your earned badges stay visible; locked badges show exactly what to do next.</p></div><Trophy size={22} /></div>
          <div className="profile-achievement-grid">{GARDEN_ACHIEVEMENTS.map(achievement => {
            const unlocked = unlockedGardenAchievements.some(item => item.id === achievement.id);
            return <article key={achievement.id} className={unlocked ? 'is-unlocked' : 'is-locked'}><span aria-hidden="true">{unlocked ? achievement.icon : '🔒'}</span><div><b>{achievement.title}</b><small>{achievement.detail}</small></div>{unlocked && <Check size={16} aria-label="Unlocked" />}</article>;
          })}</div>
          <button type="button" className="profile-card-action is-secondary" onClick={() => onNavigate?.('progress')}>View full progress <ChevronRight size={17} /></button>
        </Card>

        <Card className="profile-section-card profile-account-card"><div className="profile-card-heading"><div><p className="lumora-kicker">Signed-in account</p><h2>Session details</h2><p>Security and recovery actions stay together, separate from garden preferences.</p></div><Lock size={21} /></div><div className="profile-account-person"><ProfileAvatar profile={profile} size="small" /><div><b>{profile.name || session?.name}</b><p>{session?.demo ? 'Demo garden session' : session?.email}</p></div></div><div className="profile-account-state"><span>{session?.demo ? 'Demo' : session?.cloud ? 'Cloud account' : 'Local account'}</span><b>{session?.demo ? 'Ends with this browser session' : session?.cloud ? 'Protected by an HttpOnly server session' : session?.remember ? 'Remembered for up to 30 days' : 'Temporary browser session'}</b></div><div className="profile-account-actions">{session?.cloud && <button type="button" onClick={() => { setPasswordDraft({ currentPassword: '', nextPassword: '', confirmPassword: '' }); setPasswordOpen(true); }} className="lumora-secondary-button"><Lock size={16} /> Change password</button>}{!session?.demo && <button type="button" onClick={() => { setRecoveryKeyPassword(''); setNewRecoveryKey(''); setRecoveryKeyOpen(true); }} className="lumora-secondary-button"><KeyRound size={16} /> Recovery key</button>}</div><button type="button" onClick={onLogout} className="profile-logout-button"><LogOut size={16} /> Log out securely</button></Card>
      </section>}

      {activeTab === 'preferences' && <section id="profile-panel-preferences" role="tabpanel" aria-labelledby="profile-tab-preferences" className="profile-preferences-grid">
        <Card className="profile-preferences-summary"><span><Settings2 size={22} /></span><div><p className="lumora-kicker">Your experience</p><h2>{activePreferenceCount} of 8 preferences active</h2><p>Changes save immediately to this garden and apply across every authenticated page.</p></div><strong>{activePreferenceCount}/8</strong></Card>
        <Card className="profile-section-card"><div className="profile-card-heading"><div><p className="lumora-kicker">Daily rhythm</p><h2>Return gently</h2><p>Choose the supportive prompts that help you return without pressure.</p></div><BellRing size={22} /></div><div className="profile-settings-list"><ToggleRow checked={prefs.reminders} onChange={() => togglePreference('reminders')} Icon={BellRing} title="Gentle reminder" description={`Contextual browser check-in · permission: ${notificationStatus}`} /><label className="profile-time-setting"><span className="profile-setting-icon"><Clock3 size={18} /></span><span><b>Reminder time</b><small>Your preferred daily prompt</small></span><input aria-label="Daily reminder time" type="time" value={prefs.reminderTime} disabled={!prefs.reminders} onChange={event => setPrefs(current => ({ ...current, reminderTime: event.target.value }))} /></label><ToggleRow checked={prefs.dailyBrief} onChange={() => togglePreference('dailyBrief')} Icon={SunMedium} title="Daily return card" description="See one calm next step when you open Florivow" /><ToggleRow checked={prefs.eveningReflection} onChange={() => togglePreference('eveningReflection')} Icon={MoonStar} title="Evening reflection" description="Save an optional mood and one-line note after making progress" /></div><div className="profile-limitation-note"><Info size={16} /><p>Browser reminders are reliable while Florivow is open. Closed-app reminders require push delivery, so Florivow does not promise them yet.</p></div></Card>
        <Card className="profile-section-card"><div className="profile-card-heading"><div><p className="lumora-kicker">Experience</p><h2>Sound and motion</h2><p>These preferences apply immediately across the authenticated app.</p></div><Settings2 size={22} /></div><div className="profile-settings-list"><ToggleRow checked={prefs.sound} onChange={() => togglePreference('sound')} Icon={Volume2} title="Sound effects" description="Gentle feedback after meaningful actions" /><ToggleRow checked={prefs.reducedMotion} onChange={() => togglePreference('reducedMotion')} Icon={TimerReset} title="Reduced motion" description="Removes decorative movement and smooth scrolling" /><ToggleRow checked={prefs.reducedTransparency} onChange={() => togglePreference('reducedTransparency')} Icon={Waves} title="Reduce transparency" description="Uses solid surfaces instead of glass blur" /></div></Card>
        <Card className="profile-section-card"><div className="profile-card-heading"><div><p className="lumora-kicker">Readability</p><h2>Text and contrast</h2><p>Choose a clearer display without changing your garden data.</p></div><Eye size={22} /></div><div className="profile-settings-list"><ToggleRow checked={prefs.comfortableText} onChange={() => togglePreference('comfortableText')} Icon={Type} title="Comfortable text" description="Increases interface text and spacing" /><ToggleRow checked={prefs.highContrast} onChange={() => togglePreference('highContrast')} Icon={Eye} title="High contrast" description="Strengthens text, borders, controls, and focus rings" /></div></Card>
      </section>}

      {activeTab === 'connections' && <section id="profile-panel-connections" role="tabpanel" aria-labelledby="profile-tab-connections" className="profile-connections-layout">
        <Card className="profile-section-card"><div className="profile-card-heading"><div><p className="lumora-kicker">Fitness sources</p><h2>{connectedCount} preview{connectedCount === 1 ? '' : 's'} enabled</h2><p>Connections here are clearly labelled as browser previews or mobile bridges.</p></div><Unplug size={22} /></div><div className="profile-provider-list">{PROFILE_PROVIDERS.map(provider => {
          const connected = Boolean(fitnessConnections?.[provider.id]);
          return <article key={provider.id}><span>{provider.icon}</span><div><small>{provider.type}</small><b>{provider.name}</b><p>{provider.note}</p></div>{provider.id === 'strava' || provider.id === 'fitbit' ? <button type="button" className={connected ? 'is-connected' : ''} onClick={() => setFitnessConnections(current => ({ ...current, [provider.id]: !connected }))}>{connected ? 'Disable preview' : 'Enable preview'}</button> : connected ? <button type="button" className="is-connected" onClick={() => setFitnessConnections(current => ({ ...current, [provider.id]: false }))}>Remove saved state</button> : <em>Native app required</em>}</article>;
        })}</div><div className="profile-connection-actions"><button type="button" className="lumora-secondary-button" onClick={() => onNavigate?.('fitness')}>Open Fitness Sync <ChevronRight size={15} /></button><button type="button" onClick={disconnectAll} disabled={!connectedCount} className="profile-disconnect-button">Disconnect all</button></div></Card>
        <Card className="profile-trust-card"><ShieldCheck size={26} /><p className="lumora-kicker">Data trust</p><h2>Preview data never earns protected rewards.</h2><p>Only Florivow’s GPS tracker or a future backend-verified provider can complete protected movement missions.</p><button type="button" onClick={() => onNavigate?.('fitness')}>Review trust rules <ChevronRight size={15} /></button></Card>
      </section>}

      {activeTab === 'data' && <section id="profile-panel-data" role="tabpanel" aria-labelledby="profile-tab-data" className="profile-data-grid">
        <Card className="profile-section-card profile-backup-card"><div className="profile-card-heading"><div><p className="lumora-kicker">Portable local backup</p><h2>Export or restore your garden</h2><p>Backups contain the active garden only. Passwords, password records, other accounts, and session tokens are excluded.</p></div><DatabaseBackup size={23} /></div><div className="profile-backup-actions"><button type="button" className="profile-export-button" onClick={exportData}><Download size={17} /><span><b>Download backup</b><small>Save a portable JSON copy</small></span></button><button type="button" className="profile-restore-button" onClick={() => backupInputRef.current?.click()}><Upload size={17} /><span><b>Restore backup</b><small>Preview before replacing local data</small></span></button><input ref={backupInputRef} type="file" accept="application/json,.json" className="hidden" onChange={chooseBackup} /></div><div className="profile-local-note"><FileJson size={18} /><p>Restoring reloads Florivow after replacing this account’s local habits, missions, garden, profile, and progress.</p></div></Card>
        <Card className="profile-section-card"><div className="profile-card-heading"><div><p className="lumora-kicker">Privacy</p><h2>{session?.cloud ? 'Cloud and local data controls' : 'Local data controls'}</h2><p>{session?.cloud ? 'Delete the server account and its synced garden, or keep a portable backup before making permanent changes.' : 'This local-only build stores garden data in this browser.'}</p></div><Lock size={22} /></div><div className="profile-settings-list"><ToggleRow checked={prefs.private} onChange={() => togglePreference('private')} Icon={Lock} title="Private profile" description="Exclude personal profile details from future sharing views" /></div><div className="profile-legal-actions"><button type="button" className="lumora-secondary-button" onClick={() => openLegalDocument('privacy')}><ExternalLink size={16} /> Privacy policy</button><button type="button" className="lumora-secondary-button" onClick={() => openLegalDocument('deletion')}><ExternalLink size={16} /> Account deletion help</button></div><button type="button" onClick={() => { setDeletePhrase(''); setDeletePassword(''); setDeleteOpen(true); }} className="profile-delete-button"><Trash2 size={17} /><span><b>{session?.cloud ? 'Delete cloud account and garden' : 'Delete account and local garden'}</b><small>Permanent unless you exported a backup first</small></span><ChevronRight size={17} /></button></Card>
      </section>}
    </WorkspacePage>

    <AnimatePresence>
      {editing && <AccessibleModal onClose={() => setEditing(false)} labelledBy="profile-editor-title" describedBy="profile-editor-description" className="max-w-xl">
        <form onSubmit={event => { event.preventDefault(); saveProfile(); }}>
          <div className="profile-modal-head"><div><p className="lumora-kicker">Profile</p><h2 id="profile-editor-title">Edit gardener profile</h2><p id="profile-editor-description">Update the identity shown inside this local garden.</p></div><button type="button" className="lumora-icon-button" onClick={() => setEditing(false)} aria-label="Close profile editor"><X size={18} /></button></div>
          <div className="profile-avatar-editor"><ProfileAvatar profile={draft} /><div><button type="button" onClick={() => avatarInputRef.current?.click()} disabled={processingImage} className="lumora-secondary-button"><ImagePlus size={16} />{processingImage ? 'Processing…' : 'Upload photo'}</button>{draft.avatarDataUrl && <button type="button" onClick={() => setDraft(current => ({ ...current, avatarDataUrl: '' }))}>Remove photo</button>}<input ref={avatarInputRef} type="file" accept="image/png,image/jpeg,image/webp" onChange={handleAvatarFile} className="hidden" /><p>PNG, JPG or WebP up to 5 MB. Saved locally as a compressed image.</p></div></div>
          <div className="profile-form-grid"><label><span>Display name</span><input required maxLength="50" value={draft.name} onChange={event => setDraft({ ...draft, name: event.target.value })} /></label><label><span>Short bio</span><input maxLength="100" value={draft.bio} onChange={event => setDraft({ ...draft, bio: event.target.value })} /></label><label><span>Main goal</span><textarea maxLength="240" value={draft.goal} onChange={event => setDraft({ ...draft, goal: event.target.value })} /></label></div>
          <div className="profile-modal-actions"><button type="button" className="lumora-secondary-button" onClick={() => setEditing(false)}>Cancel</button><button type="submit" className="lumora-primary-button">Save profile</button></div>
        </form>
      </AccessibleModal>}

      {restorePreview && <AccessibleModal onClose={() => !restoring && setRestorePreview(null)} labelledBy="restore-backup-title" describedBy="restore-backup-description" className="max-w-2xl">
        <div className="profile-modal-head"><div><p className="lumora-kicker">Backup preview</p><h2 id="restore-backup-title">Review before restoring</h2><p id="restore-backup-description">This will replace the current local garden for this account. It does not change your password or sign-in session.</p></div><button type="button" className="lumora-icon-button" disabled={restoring} onClick={() => setRestorePreview(null)} aria-label="Close backup preview"><X size={18} /></button></div>
        <div className="profile-restore-source"><FileJson size={23} /><div><small>{restorePreview.filename}</small><b>{restorePreview.inspection.sourceName}</b><p>{restorePreview.inspection.exportedAt ? `Exported ${new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(restorePreview.inspection.exportedAt)}` : 'Export date unavailable'}</p></div></div>
        <div className="profile-restore-summary">{[
          ['Habits', restorePreview.inspection.summary.habits],
          ['Missions', restorePreview.inspection.summary.activities],
          ['Planted plots', restorePreview.inspection.summary.plantedPlots],
          ['Harvests', restorePreview.inspection.summary.harvests],
          ['Harvest items', restorePreview.inspection.summary.fruit],
          ['Petals', restorePreview.inspection.summary.petals],
        ].map(([label, value]) => <div key={label}><strong>{value}</strong><span>{label}</span></div>)}</div>
        <div className="profile-restore-warning"><RotateCcw size={18} /><p>Export the current garden first if you may want to return to it. Active timers and in-progress GPS runs are intentionally not restored.</p></div>
        <div className="profile-modal-actions"><button type="button" className="lumora-secondary-button" disabled={restoring} onClick={() => setRestorePreview(null)}>Cancel</button><button type="button" className="lumora-primary-button" disabled={restoring} onClick={restoreBackup}>{restoring ? 'Restoring…' : 'Replace and restore'}</button></div>
      </AccessibleModal>}

      {passwordOpen && <AccessibleModal onClose={() => !passwordChanging && setPasswordOpen(false)} labelledBy="change-password-title" describedBy="change-password-description" className="max-w-lg">
        <form onSubmit={changePassword}>
          <div className="profile-modal-head"><div><p className="lumora-kicker">Account security</p><h2 id="change-password-title">Change password</h2><p id="change-password-description">The server will replace the scrypt password record and revoke other active sessions.</p></div><button type="button" className="lumora-icon-button" disabled={passwordChanging} onClick={() => setPasswordOpen(false)} aria-label="Close password change"><X size={18} /></button></div>
          <div className="profile-form-grid"><label><span>Current password</span><input type="password" required autoComplete="current-password" value={passwordDraft.currentPassword} onChange={event => setPasswordDraft(current => ({ ...current, currentPassword: event.target.value }))} /></label><label><span>New password</span><input type="password" required autoComplete="new-password" value={passwordDraft.nextPassword} onChange={event => setPasswordDraft(current => ({ ...current, nextPassword: event.target.value }))} placeholder="8+ characters, uppercase and number" /></label><label><span>Confirm new password</span><input type="password" required autoComplete="new-password" value={passwordDraft.confirmPassword} onChange={event => setPasswordDraft(current => ({ ...current, confirmPassword: event.target.value }))} /></label></div>
          <div className="profile-modal-actions"><button type="button" className="lumora-secondary-button" disabled={passwordChanging} onClick={() => setPasswordOpen(false)}>Cancel</button><button type="submit" className="lumora-primary-button" disabled={passwordChanging}>{passwordChanging ? 'Updating…' : 'Update password'}</button></div>
        </form>
      </AccessibleModal>}

      {recoveryKeyOpen && <AccessibleModal onClose={() => !recoveryKeyCreating && !newRecoveryKey && setRecoveryKeyOpen(false)} labelledBy="recovery-key-title" describedBy="recovery-key-description" className="max-w-lg">
        {!newRecoveryKey ? <form onSubmit={createNewRecoveryKey}>
          <div className="profile-modal-head"><div><p className="lumora-kicker">Account recovery</p><h2 id="recovery-key-title">Create a new recovery key</h2><p id="recovery-key-description">Enter your current password. The new key will replace any older key and will be shown only once.</p></div><button type="button" className="lumora-icon-button" disabled={recoveryKeyCreating} onClick={() => setRecoveryKeyOpen(false)} aria-label="Close recovery key dialog"><X size={18} /></button></div>
          <div className="profile-form-grid"><label><span>Current password</span><input type="password" required autoComplete="current-password" value={recoveryKeyPassword} onChange={event => setRecoveryKeyPassword(event.target.value)} /></label></div>
          <div className="profile-restore-warning"><KeyRound size={18} /><p>Florivow stores only a protected fingerprint. Losing both your password and recovery key means the account cannot be recovered.</p></div>
          <div className="profile-modal-actions"><button type="button" className="lumora-secondary-button" disabled={recoveryKeyCreating} onClick={() => setRecoveryKeyOpen(false)}>Cancel</button><button type="submit" className="lumora-primary-button" disabled={recoveryKeyCreating || !recoveryKeyPassword}>{recoveryKeyCreating ? 'Creating…' : 'Create new key'}</button></div>
        </form> : <div>
          <div className="profile-modal-head"><div><p className="lumora-kicker">Save this now</p><h2 id="recovery-key-title">Your new recovery key</h2><p id="recovery-key-description">The previous key no longer works. Store this one in a password manager or another private place.</p></div></div>
          <code className="block select-all break-all rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-center font-mono text-lg font-black tracking-widest text-emerald-900">{newRecoveryKey}</code>
          <div className="profile-restore-warning"><ShieldCheck size={18} /><p>Anyone with this key and your email can reset your password. Do not share it.</p></div>
          <div className="profile-modal-actions"><button type="button" className="lumora-secondary-button" onClick={copyRecoveryKey}><Copy size={16} /> Copy key</button><button type="button" className="lumora-primary-button" onClick={() => { setRecoveryKeyOpen(false); setNewRecoveryKey(''); }}>I saved it</button></div>
        </div>}
      </AccessibleModal>}

      {deleteOpen && <AccessibleModal onClose={() => !deletingAccount && setDeleteOpen(false)} labelledBy="delete-profile-title" describedBy="delete-profile-description" className="max-w-lg">
        <div className="profile-modal-head"><div><p className="lumora-kicker is-danger">Permanent {session?.cloud ? 'cloud' : 'local'} deletion</p><h2 id="delete-profile-title">Delete this account and garden?</h2><p id="delete-profile-description">{session?.cloud ? 'This removes the server account, active sessions, synced garden, and this device cache.' : 'This removes account access and all Florivow data from this browser.'}</p></div><button type="button" className="lumora-icon-button" disabled={deletingAccount} onClick={() => setDeleteOpen(false)} aria-label="Close delete confirmation"><X size={18} /></button></div>
        <div className="profile-delete-warning">This cannot be undone unless you downloaded a backup first. Type <b>DELETE</b> below to confirm.</div>
        {session?.cloud && <label className="profile-delete-field"><span>Account password</span><input type="password" autoComplete="current-password" value={deletePassword} onChange={event => setDeletePassword(event.target.value)} placeholder="Your password" /></label>}
        <label className="profile-delete-field"><span>Confirmation phrase</span><input autoComplete="off" value={deletePhrase} onChange={event => setDeletePhrase(event.target.value)} placeholder="DELETE" /></label>
        <div className="profile-modal-actions"><button type="button" className="lumora-secondary-button" disabled={deletingAccount} onClick={() => setDeleteOpen(false)}>Cancel</button><button type="button" className="profile-danger-button" onClick={deleteAllData} disabled={deletePhrase !== 'DELETE' || (session?.cloud && !deletePassword) || deletingAccount}>{deletingAccount ? 'Deleting…' : 'Delete everything'}</button></div>
      </AccessibleModal>}
    </AnimatePresence>
  </>;
}
