import { useEffect, useMemo, useRef, useState } from 'react';
import '../styles/today-reference-1605.css';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowDown, ArrowRight, ArrowUp, BookOpen, Brain, CalendarCheck, CalendarDays,
  Check, ChevronRight, Clock3, CloudSun, Dumbbell, Edit3, Flame, Footprints, GlassWater, ImagePlus,
  HeartPulse, Leaf, Moon, MoonStar, MoreHorizontal, PackageOpen, Pause, Play, Plus, Repeat2, RotateCcw,
  UserRoundPlus,
  Sparkles, Sprout, SunMedium, TimerReset, Trash2, TrendingUp, Trophy, Upload, X
} from 'lucide-react';
import { useAccessibleDialog, useCurrentDateKey } from '../hooks';
import { getLocalDateKey } from '../utils';
import { checkpointTimerState, createTimerState, formatTime, getElapsed, isTimerForDate, pauseTimerState, readStoredTimer, resumeTimerState } from '../timerLogic';
import { DashboardTopBar, EmptyState, TodayWorkspaceTabs, WorkspacePage } from './DashboardUI';
import SeedArtwork from './SeedArtwork';
import { getSeedById } from '../data.js';
import { WATER_DROPS_PER_COMPLETION } from '../productConfig.js';
import { getActivityImage } from '../dailyActivities.js';
import { resizeProfileImage } from '../profileSettings.js';
import {
  dismissDailyBrief,
  dismissEveningReflection,
  saveEveningReflection,
  shouldOfferEveningReflection,
  shouldShowDailyBrief,
} from '../dailyReturn.js';

const categoryIcons = {
  Fitness: Dumbbell,
  Learning: BookOpen,
  Mindfulness: Brain,
  Wellness: HeartPulse,
  Recovery: Moon,
};

function ActivityPhoto({ activity, className = '', eager = false }) {
  const image = getActivityImage(activity);
  if (!image) return null;
  return <img src={image} alt={`${activity?.title || 'Habit'} activity`} className={className} loading={eager ? 'eager' : 'lazy'} decoding="async" />;
}

function ActivityGlyph({ activity, size = 20 }) {
  const image = getActivityImage(activity);
  if (image) return <img src={image} alt="" className="activity-glyph-image" style={{ width: size, height: size }} loading="lazy" decoding="async" />;
  const title = String(activity?.title || '').toLowerCase();
  let Icon = categoryIcons[activity?.category] || CalendarDays;
  if (title.includes('run') || title.includes('walk')) Icon = Footprints;
  else if (title.includes('water') || title.includes('drink')) Icon = GlassWater;
  else if (title.includes('sleep') || title.includes('rest')) Icon = MoonStar;
  else if (title.includes('read') || title.includes('learn')) Icon = BookOpen;
  return <Icon size={size} strokeWidth={2.1} />;
}

const PERIODS = [
  { id: 'Morning', icon: SunMedium, note: 'Start with intention' },
  { id: 'Afternoon', icon: CloudSun, note: 'Protect your momentum' },
  { id: 'Evening', icon: MoonStar, note: 'Close the day gently' },
  { id: 'Anytime', icon: CalendarDays, note: 'Complete whenever it fits' },
];

const FALLBACK_TIMER_STORAGE_KEY = 'vg-active-mission-timer-v1';
const TIMER_CHECKPOINT_MS = 1000;

const MISSION_TEMPLATES = [
  { id: 'meditate', title: 'Morning meditation', category: 'Mindfulness', timeOfDay: 'Morning', verificationType: 'timer', duration: 10, targetCount: 1, emoji: '🧘', note: 'Breathe slowly and give your attention one quiet place.' },
  { id: 'read', title: 'Read and learn', category: 'Learning', timeOfDay: 'Afternoon', verificationType: 'timer', duration: 25, targetCount: 1, emoji: '📚', note: 'Read without switching tasks and capture one useful idea.' },
  { id: 'strength', title: 'Strength training', category: 'Fitness', timeOfDay: 'Anytime', verificationType: 'timer', duration: 20, targetCount: 1, emoji: '💪', note: 'Complete a focused strength session with controlled form.' },
  { id: 'hydrate', title: 'Drink water', category: 'Wellness', timeOfDay: 'Anytime', verificationType: 'counter', duration: 0, targetCount: 8, emoji: '💧', note: 'Build steady hydration across the day, one glass at a time.' },
  { id: 'recover', title: 'Evening wind-down', category: 'Recovery', timeOfDay: 'Evening', verificationType: 'timer', duration: 10, targetCount: 1, emoji: '🌙', note: 'Step away from stimulation and prepare your body for rest.' },
];

function getMissionReward(form) {
  const effort=form?.verificationType==='counter'?Number(form?.targetCount||1):Number(form?.duration||1);
  return Math.max(6,Math.min(25,Math.round(effort/2)));
}

function getCounterProgress(activity, dateKey) {
  if (activity?.verificationType !== 'counter') return Math.max(0, Number(activity?.progressCount || 0));
  if (activity.progressDate !== dateKey) return 0;
  return Math.max(0, Number(activity.progressCount || 0));
}

function getMissionPeriod(activity) {
  if (activity?.timeOfDay && PERIODS.some(period => period.id === activity.timeOfDay)) return activity.timeOfDay;
  const title = String(activity?.title || '').toLowerCase();
  if (title.includes('sleep') || title.includes('journal') || activity?.category === 'Recovery') return 'Evening';
  if (activity?.category === 'Learning') return 'Afternoon';
  if (activity?.category === 'Mindfulness' || activity?.category === 'Fitness') return 'Morning';
  return 'Anytime';
}

function isScheduledForDate(activity, dateKey) {
  return activity?.scheduleType !== 'once' || activity?.scheduledDate === dateKey;
}

function getGreeting(displayName = 'gardener') {
  const hour = new Date().getHours();
  const firstName = String(displayName || 'gardener').trim().split(/\s+/)[0] || 'gardener';
  if (hour < 12) return `Good morning, ${firstName}.`;
  if (hour < 18) return `Good afternoon, ${firstName}.`;
  return `Good evening, ${firstName}.`;
}

function parseDateKey(dateKey) {
  const [year, month, day] = String(dateKey || '').split('-').map(Number);
  return new Date(year || 1970, Math.max(0, (month || 1) - 1), day || 1, 12, 0, 0, 0);
}

function formatDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function activityWasCompletedOn(activity, dateKey) {
  return activity?.completedDate === dateKey || (activity?.completionHistory || []).includes(dateKey);
}

function TimerModal({ activity, timer, now, onClose, onStart, onPause, onResume, onReset, onFinish }) {
  const panelRef = useRef(null);
  useAccessibleDialog({ active: Boolean(activity), containerRef: panelRef, onClose });
  if (!activity) return null;
  const elapsed = getElapsed(timer, now);
  const targetMs = activity.duration * 60 * 1000;
  const reached = elapsed >= targetMs;
  const progress = Math.min(100, (elapsed / Math.max(targetMs, 1)) * 100);
  const overtime = Math.max(0, elapsed - targetMs);

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[90] grid place-items-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.section
        ref={panelRef}
        tabIndex={-1}
        role="dialog" aria-modal="true" aria-labelledby="today-timer-title"
        initial={{ y: 25, scale: .97 }} animate={{ y: 0, scale: 1 }} exit={{ y: 20, scale: .97 }}
        onClick={event => event.stopPropagation()}
        className="lumora-modal w-full max-w-xl overflow-hidden"
      >
        <div className="bg-[#12291b] p-7 text-white md:p-9">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-black uppercase tracking-[.16em] text-[#b9db8f]">Focused mission timer</p>
              <h2 id="today-timer-title" className="mt-3 flex items-center gap-3 text-3xl font-black"><ActivityGlyph activity={activity} size={27}/>{activity.title}</h2>
            </div>
            <button type="button" onClick={onClose} className="lumora-icon-button lumora-icon-button--dark grid h-10 w-10 place-items-center rounded-full" aria-label="Close timer"><X size={18}/></button>
          </div>
          <div className="mt-9 text-center">
            <div className="font-mono text-6xl font-black tracking-tight md:text-7xl">{formatTime(elapsed)}</div>
            <p className="mt-3 text-sm text-white/60">Target: {activity.duration} minutes</p>
          </div>
          <div className="mt-8 h-2 overflow-hidden rounded-full bg-white/10"><motion.div animate={{ width: `${progress}%` }} className="h-full rounded-full bg-[#b9db8f]"/></div>
          <div className="mt-3 flex justify-between gap-4 text-xs text-white/55">
            <span>{Math.round(progress)}% complete</span>
            <span>{reached ? `Goal reached${overtime >= 1000 ? ` · +${formatTime(overtime)}` : ''}` : `${formatTime(targetMs - elapsed)} remaining`}</span>
          </div>
        </div>
        <div className="p-7 md:p-9">
          <div className={`rounded-2xl p-4 text-sm ${reached ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-50 text-amber-900'}`}>
            {reached
              ? 'Required time complete. Continue if you wish, or finish now to claim the reward.'
              : 'Pausing stops the timer safely. Leaving or closing the app pauses the session automatically.'}
          </div>
          {timer?.status === 'paused' && timer?.interrupted && (
            <div className="mt-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">This session was paused automatically when the app lost focus. Resume when you are ready.</div>
          )}
          <div className="mt-6 grid grid-cols-2 gap-3">
            {!timer && <button type="button" onClick={onStart} className="col-span-2 inline-flex items-center justify-center gap-2 rounded-full bg-[#183C2C] py-4 font-black text-white"><Play size={19}/> Start timer</button>}
            {timer?.status === 'running' && <button type="button" onClick={onPause} className="inline-flex items-center justify-center gap-2 rounded-full bg-[#d5eaaa] py-4 font-black text-[#183C2C]"><Pause size={19}/> Pause</button>}
            {timer?.status === 'paused' && <button type="button" onClick={onResume} className="inline-flex items-center justify-center gap-2 rounded-full bg-[#d5eaaa] py-4 font-black text-[#183C2C]"><Play size={19}/> Resume</button>}
            {timer && <button type="button" onClick={onReset} className="inline-flex items-center justify-center gap-2 rounded-full border border-black/10 bg-white py-4 font-black"><RotateCcw size={19}/> Reset</button>}
            {timer && <button type="button" disabled={!reached} onClick={onFinish} className="col-span-2 inline-flex items-center justify-center gap-2 rounded-full bg-emerald-600 py-4 font-black text-white disabled:cursor-not-allowed disabled:opacity-35"><Check size={19}/> Finish and claim +{activity.reward} petals · +1 water</button>}
          </div>
        </div>
      </motion.section>
    </motion.div>
  );
}

function MissionEditor({ mode, form, setForm, isGps, onClose, onSubmit }) {
  const panelRef = useRef(null);
  const imageInputRef = useRef(null);
  const [imageError, setImageError] = useState('');
  const [imageBusy, setImageBusy] = useState(false);
  useAccessibleDialog({ containerRef: panelRef, onClose });
  const isTimed = form.verificationType === 'timer';
  const previewReward=getMissionReward(form);
  const applyTemplate=template=>setForm(current=>({...current,...template,scheduleType:'daily',image:''}));
  const handleImageFile = async event => {
    const file = event.target.files?.[0];
    if (!file) return;
    setImageBusy(true);
    setImageError('');
    try {
      const image = await resizeProfileImage(file, 900);
      setForm(current => ({ ...current, image }));
    } catch (error) {
      setImageError(error instanceof Error ? error.message : 'The image could not be added.');
    } finally {
      setImageBusy(false);
      event.target.value = '';
    }
  };
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[85] grid place-items-center bg-black/55 p-4 backdrop-blur-sm" onClick={onClose}>
      <motion.form
        ref={panelRef}
        tabIndex={-1}
        role="dialog" aria-modal="true" aria-labelledby="mission-editor-title"
        initial={{ y: 25, scale: .97 }} animate={{ y: 0, scale: 1 }} exit={{ y: 20, scale: .97 }}
        onSubmit={onSubmit} onClick={event => event.stopPropagation()}
        className="lumora-modal max-h-[calc(100dvh-2rem)] w-full max-w-2xl overflow-y-auto p-6 md:p-8"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-black uppercase tracking-[.16em] text-emerald-700">{mode === 'edit' ? 'Edit mission' : 'Custom mission'}</p>
            <h2 id="mission-editor-title" className="mt-2 text-3xl font-black">{mode === 'edit' ? 'Refine this mission' : 'Add to your day'}</h2>
            <p className="mt-2 text-sm text-black/50">Choose whether this appears once today or repeats every day.</p>
          </div>
          <button type="button" onClick={onClose} className="lumora-icon-button grid h-10 w-10 shrink-0 place-items-center rounded-full" aria-label="Close mission editor"><X size={18}/></button>
        </div>

        {mode!=='edit'&&<div className="mission-template-picker"><div><small>Quick start</small><b>Begin with a proven routine</b></div><div>{MISSION_TEMPLATES.map(template=><button type="button" key={template.id} onClick={()=>applyTemplate(template)} className={form.title===template.title?'is-selected':''}><span>{template.emoji}</span>{template.title}</button>)}</div></div>}

        <div className="mt-7 grid gap-4 md:grid-cols-2">
          <label className="block text-sm font-bold md:col-span-2">Mission name
            <input required value={form.title} onChange={event => setForm(current => ({ ...current, title: event.target.value }))} placeholder="Example: Practice C programming" className="mt-2 w-full px-4 py-3"/>
          </label>
          <label className="block text-sm font-bold">Category
            <select value={form.category} onChange={event => setForm(current => ({ ...current, category: event.target.value }))} className="mt-2 w-full px-4 py-3">{Object.keys(categoryIcons).map(category => <option key={category}>{category}</option>)}</select>
          </label>
          <label className="block text-sm font-bold">Time of day
            <select value={form.timeOfDay} onChange={event => setForm(current => ({ ...current, timeOfDay: event.target.value }))} className="mt-2 w-full px-4 py-3">{PERIODS.map(period => <option key={period.id}>{period.id}</option>)}</select>
          </label>
          <label className="block text-sm font-bold">Schedule
            <select value={form.scheduleType} onChange={event => setForm(current => ({ ...current, scheduleType: event.target.value }))} className="mt-2 w-full px-4 py-3">
              <option value="once">One-time · today only</option>
              <option value="daily">Repeat every day</option>
            </select>
          </label>
          <label className="block text-sm font-bold">Verification
            <select disabled={isGps} value={form.verificationType} onChange={event => setForm(current => ({ ...current, verificationType: event.target.value }))} className="mt-2 w-full px-4 py-3 disabled:opacity-60">
              {isGps && <option value="gps">GPS verified</option>}
              {!isGps && <><option value="timer">Focused timer</option><option value="counter">Simple counter</option></>}
            </select>
          </label>
          {isTimed && !isGps && <label className="block text-sm font-bold">Required minutes
            <input type="number" min="1" max="300" value={form.duration} onChange={event => setForm(current => ({ ...current, duration: event.target.value }))} className="mt-2 w-full px-4 py-3"/>
          </label>}
          {form.verificationType === 'counter' && <label className="block text-sm font-bold">Target count
            <input type="number" min="1" max="100" value={form.targetCount} onChange={event => setForm(current => ({ ...current, targetCount: event.target.value }))} className="mt-2 w-full px-4 py-3"/>
          </label>}
          <label className="block text-sm font-bold">Emoji
            <input value={form.emoji} maxLength="4" onChange={event => setForm(current => ({ ...current, emoji: event.target.value }))} className="mt-2 w-full px-4 py-3"/>
          </label>
          <label className="block text-sm font-bold md:col-span-2">Short note
            <input value={form.note} maxLength="100" onChange={event => setForm(current => ({ ...current, note: event.target.value }))} placeholder="What does success look like?" className="mt-2 w-full px-4 py-3"/>
          </label>
          <div className="mission-image-field md:col-span-2">
            <div className="mission-image-preview">
              {form.image ? <img src={form.image} alt="Mission preview" /> : <span><ImagePlus size={22}/></span>}
            </div>
            <div>
              <b>Mission picture</b>
              <p>Paste an image link or upload a photo from this device.</p>
              <div className="mission-image-controls">
                <input type="url" value={form.image || ''} onChange={event => { setImageError(''); setForm(current => ({ ...current, image: event.target.value })); }} placeholder="Paste image URL" aria-label="Mission image URL" />
                <button type="button" onClick={() => imageInputRef.current?.click()} disabled={imageBusy}><Upload size={16}/>{imageBusy ? 'Adding…' : 'Upload'}</button>
                {form.image && <button type="button" className="is-clear" onClick={() => setForm(current => ({ ...current, image: '' }))}>Remove</button>}
              </div>
              <input ref={imageInputRef} type="file" accept="image/*" hidden onChange={handleImageFile}/>
              {imageError && <small role="alert">{imageError}</small>}
            </div>
          </div>
        </div>
        <div className="mt-6 rounded-2xl bg-[#f5f5f7] p-4 text-sm text-black/55">
          {form.scheduleType === 'once'
            ? 'This mission appears only today. It stays in your history after completion but will not return tomorrow.'
            : 'This mission returns each day. Today’s completion remains stored in its history.'}
        </div>
        <section className="mission-editor-preview" aria-label="Mission preview"><div className="mission-editor-preview-art"><ActivityPhoto activity={form} className="mission-editor-preview-image"/><span>{form.emoji||'🌱'}</span></div><div><small>Live preview</small><h3>{form.title||'Your mission name'}</h3><p>{form.note||'Add a short, encouraging description of what success looks like.'}</p><div><span><Clock3 size={14}/>{form.verificationType==='counter'?`${form.targetCount||1} check-ins`:`${form.duration||1} min`}</span><span><Sparkles size={14}/>+{previewReward} petals</span><span><GlassWater size={14}/>+{WATER_DROPS_PER_COMPLETION} water</span></div></div></section>
        <button type="submit" className="mt-6 w-full rounded-full bg-[#183C2C] py-3.5 font-black text-white">{mode === 'edit' ? 'Save mission changes' : 'Add mission'}</button>
      </motion.form>
    </motion.div>
  );
}

function RewardBridge({ reward, nextAction, onGarden, onDismiss }) {
  if(!reward)return null;
  const ActionIcon=nextAction.icon;
  return <motion.section className="today-reward-bridge" initial={{opacity:0,y:-12,scale:.98}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:-8,scale:.99}} role="status" aria-live="polite" aria-labelledby="today-reward-title">
    <span className="today-reward-bridge__celebration"><Sparkles size={22}/></span>
    <div className="today-reward-bridge__copy"><small>Mission complete</small><h2 id="today-reward-title">{reward.title} strengthened your garden.</h2><p>Your rewards are ready now. Use them immediately or continue with today’s plan.</p></div>
    <div className="today-reward-bridge__rewards"><span><Sparkles size={17}/><b>+{reward.petals}</b><small>petals</small></span><span><GlassWater size={17}/><b>+{reward.water}</b><small>water</small></span></div>
    <div className="today-reward-bridge__actions"><button type="button" className="is-primary" onClick={onGarden}><ActionIcon size={17}/>{nextAction.label}<ArrowRight size={15}/></button><button type="button" onClick={onDismiss}>Keep going</button></div>
    <button type="button" className="today-reward-bridge__close" onClick={onDismiss} aria-label="Dismiss reward summary"><X size={16}/></button>
  </motion.section>;
}

function DeleteMissionDialog({ activity, onClose, onConfirm }) {
  const panelRef = useRef(null);
  useAccessibleDialog({ active: Boolean(activity), containerRef: panelRef, onClose });
  if (!activity) return null;
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[95] grid place-items-center bg-black/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <motion.section ref={panelRef} tabIndex={-1} role="alertdialog" aria-modal="true" aria-labelledby="delete-mission-title" initial={{ y: 18, scale: .98 }} animate={{ y: 0, scale: 1 }} exit={{ y: 12, scale: .98 }} onClick={event => event.stopPropagation()} className="lumora-modal w-full max-w-md p-7">
        <span className="grid h-12 w-12 place-items-center rounded-2xl bg-red-50 text-red-600"><Trash2 size={21}/></span>
        <h2 id="delete-mission-title" className="mt-5 text-2xl font-black">Delete “{activity.title}”?</h2>
        <p className="mt-2 text-sm leading-6 text-black/50">This removes the mission and its saved completion history from this browser.</p>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button type="button" onClick={onClose} className="lumora-secondary-button">Keep mission</button>
          <button type="button" onClick={onConfirm} className="rounded-full bg-red-600 px-4 py-3 font-black text-white">Delete mission</button>
        </div>
      </motion.section>
    </motion.div>
  );
}

const RETURN_PAGE_LABELS = {
  garden: 'Garden',
  progress: 'Growth Journal',
  profile: 'Profile',
  habits: 'Habits',
  fitness: 'Fitness',
  plant: 'Seed Bank',
  harvest: 'Harvest',
};

function DailyReturnCard({ visit, displayName, focus, remainingCount, readyToHarvest, previousPage, onStart, onContinue, onDismiss }) {
  const firstName = String(displayName || 'gardener').trim().split(/\s+/)[0] || 'gardener';
  const returningAfterBreak = Boolean(visit?.returningAfterBreak);
  const continuationLabel = RETURN_PAGE_LABELS[previousPage];
  const hasContinuation = Boolean(continuationLabel && previousPage !== 'today');

  return (
    <section className={`daily-return-card ${returningAfterBreak ? 'is-welcome-back' : ''}`} aria-labelledby="daily-return-title">
      <div className="daily-return-card__icon" aria-hidden="true">{returningAfterBreak ? <Leaf size={21}/> : <SunMedium size={21}/>}</div>
      <div className="daily-return-card__copy">
        <p className="daily-return-card__kicker">{returningAfterBreak ? 'Welcome back' : 'Today at a glance'}</p>
        <h2 id="daily-return-title">{returningAfterBreak ? `Good to see you again, ${firstName}.` : `A gentle plan for ${firstName}`}</h2>
        <p>{returningAfterBreak
          ? `You were away for ${visit.gapDays} days. Nothing needs catching up—begin with one useful step.`
          : focus
            ? `${focus.title} is the clearest next action${readyToHarvest ? `, and ${readyToHarvest} harvest${readyToHarvest === 1 ? ' is' : 's are'} waiting.` : '.'}`
            : remainingCount === 0
              ? 'Today’s plan is complete. A quiet garden visit is enough.'
              : 'Choose one small action and let the rest of the day stay flexible.'}</p>
        <div className="daily-return-card__actions">
          <button type="button" className="daily-return-card__primary" onClick={onStart}>
            {focus ? <><Sparkles size={16}/> Start next step</> : <><Sprout size={16}/> Visit my garden</>}
          </button>
          {hasContinuation && <button type="button" className="daily-return-card__secondary" onClick={onContinue}>Continue in {continuationLabel} <ArrowRight size={15}/></button>}
        </div>
      </div>
      <button type="button" className="daily-return-card__dismiss" onClick={onDismiss} aria-label="Dismiss today’s return card"><X size={16}/></button>
    </section>
  );
}

const REFLECTION_MOODS = [
  { id: 'proud', emoji: '🌤️', label: 'Proud' },
  { id: 'steady', emoji: '🌿', label: 'Steady' },
  { id: 'tired', emoji: '🌙', label: 'Tired' },
];

function EveningReflectionCard({ onSave, onSkip }) {
  const [mood, setMood] = useState('steady');
  const [note, setNote] = useState('');

  return (
    <section className="evening-reflection-card" aria-labelledby="evening-reflection-title">
      <div className="evening-reflection-card__heading">
        <span aria-hidden="true"><MoonStar size={20}/></span>
        <div><p>Evening reflection</p><h2 id="evening-reflection-title">How did today feel?</h2></div>
      </div>
      <p className="evening-reflection-card__helper">This is optional. Save one honest sentence, or simply choose a feeling and close the day.</p>
      <div className="evening-reflection-card__moods" role="group" aria-label="Choose how today felt">
        {REFLECTION_MOODS.map(item => <button type="button" key={item.id} className={mood === item.id ? 'is-selected' : ''} onClick={() => setMood(item.id)} aria-pressed={mood === item.id}><span>{item.emoji}</span>{item.label}</button>)}
      </div>
      <label className="evening-reflection-card__field"><span>One line about today <small>optional</small></span><textarea value={note} maxLength={160} rows={2} onChange={event => setNote(event.target.value)} placeholder="What worked, or what would make tomorrow gentler?"/><small>{note.length}/160</small></label>
      <div className="evening-reflection-card__actions"><button type="button" className="evening-reflection-card__skip" onClick={onSkip}>Not tonight</button><button type="button" className="evening-reflection-card__save" onClick={() => onSave({ mood, note })}><Check size={16}/> Save reflection</button></div>
    </section>
  );
}

export default function TodayDashboard({
  vitality, activities, setActivities, coins, seeds, waterDrops, setCoins, setWaterDrops,
  plots = [], onNavigate, onStartRun,
  timerStorageKey = FALLBACK_TIMER_STORAGE_KEY, dailyReturnState = {}, setDailyReturnState,
  returnVisit = {}, dailyBriefEnabled = true, eveningReflectionEnabled = true, displayName = 'gardener',
  isDemo = false, onCreateAccount,
}) {
  const [filter, setFilter] = useState('All');
  const [showAllMissions, setShowAllMissions] = useState(true);
  const [expandedMissionId, setExpandedMissionId] = useState(null);
  const [openMissionMenuId, setOpenMissionMenuId] = useState(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [deleteTargetId, setDeleteTargetId] = useState(null);
  const [selectedActivityId, setSelectedActivityId] = useState(null);
  const [notice, setNotice] = useState('');
  const [completionReward,setCompletionReward]=useState(null);
  const today = useCurrentDateKey();
  const firstName = String(displayName || 'Garden').trim().split(/\s+/)[0] || 'Garden';
  const [timer, setTimer] = useState(() => readStoredTimer(window.localStorage, timerStorageKey));
  const timerRef = useRef(timer);
  const completionLocksRef = useRef(new Set());
  const goalNoticeRef = useRef('');
  const noticeTimeoutRef = useRef(0);
  const [now, setNow] = useState(Date.now());
  const emptyForm = useMemo(() => ({
    title: '', category: 'Fitness', timeOfDay: 'Morning', scheduleType: 'once',
    verificationType: 'timer', duration: 20, targetCount: 1, emoji: '🌱', note: '', image: '',
  }), []);
  const [form, setForm] = useState(emptyForm);
  const activeTimer = isTimerForDate(timer, today) ? timer : null;

  const showNotice = message => {
    window.clearTimeout(noticeTimeoutRef.current);
    setNotice(message);
    noticeTimeoutRef.current = window.setTimeout(() => setNotice(''), 3600);
  };

  useEffect(() => () => window.clearTimeout(noticeTimeoutRef.current), []);

  useEffect(() => {
    if (!openMissionMenuId) return undefined;
    const closeMenu = event => {
      if (!(event.target instanceof Element) || !event.target.closest('[data-mission-menu]')) setOpenMissionMenuId(null);
    };
    document.addEventListener('pointerdown', closeMenu);
    return () => document.removeEventListener('pointerdown', closeMenu);
  }, [openMissionMenuId]);

  useEffect(() => {
    if (timer && !isTimerForDate(timer, today)) {
      setTimer(null);
      setSelectedActivityId(null);
      setNow(Date.now());
    }
  }, [timer, today]);

  useEffect(() => {
    timerRef.current = timer;
    if (isTimerForDate(timer, today)) localStorage.setItem(timerStorageKey, JSON.stringify(timer));
    else localStorage.removeItem(timerStorageKey);
  }, [timer, timerStorageKey, today]);

  const activeTimerActivityId = activeTimer?.activityId;
  const activeTimerStatus = activeTimer?.status;

  useEffect(() => {
    if (!activeTimerActivityId || activeTimerStatus !== 'running') return undefined;
    const checkpoint = () => {
      const checkpointAt = Date.now();
      setNow(checkpointAt);
      setTimer(current => {
        if (!isTimerForDate(current, today) || current.status !== 'running') return current;
        return checkpointTimerState(current, { now: checkpointAt, dateKey: today });
      });
    };
    const id = window.setInterval(checkpoint, TIMER_CHECKPOINT_MS);
    return () => window.clearInterval(id);
  }, [activeTimerActivityId, activeTimerStatus, today]);

  useEffect(() => {
    const pauseAndPersist = () => {
      const current = timerRef.current;
      const currentDate = getLocalDateKey();
      if (!isTimerForDate(current, currentDate) || current.status !== 'running') return;
      const pausedAt = Date.now();
      const paused = pauseTimerState(current, { now: pausedAt, dateKey: currentDate, interrupted: true });
      timerRef.current = paused;
      try { localStorage.setItem(timerStorageKey, JSON.stringify(paused)); } catch { /* Storage may be unavailable. */ }
      setTimer(paused);
      setNow(pausedAt);
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') pauseAndPersist();
    };
    window.addEventListener('pagehide', pauseAndPersist);
    window.addEventListener('beforeunload', pauseAndPersist);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('pagehide', pauseAndPersist);
      window.removeEventListener('beforeunload', pauseAndPersist);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [timerStorageKey]);

  useEffect(() => {
    if (activeTimer && !activities.some(activity => activity.id === activeTimer.activityId)) setTimer(null);
  }, [activities, activeTimer]);

  useEffect(() => {
    setActivities(items => {
      let changed = false;
      const nextItems = items.map(activity => {
        if (activity.verificationType !== 'counter') return activity;
        const count = Math.max(0, Number(activity.progressCount || 0));
        if (count === 0 || activity.progressDate === today) return activity;
        changed = true;
        if (!activity.progressDate && activity.completedDate === today) return { ...activity, progressDate: today };
        return { ...activity, progressCount: 0, progressDate: null };
      });
      return changed ? nextItems : items;
    });
  }, [today, setActivities]);

  const todayActivities = useMemo(() => activities.filter(activity => isScheduledForDate(activity, today)), [activities, today]);
  const completed = todayActivities.filter(activity => activity.completedDate === today).length;
  const remainingActivities = useMemo(() => todayActivities.filter(activity => activity.completedDate !== today), [todayActivities, today]);
  const remainingCount = remainingActivities.length;
  const totalMinutes = todayActivities.filter(activity => activity.completedDate === today).reduce((sum, activity) => sum + Number(activity.actualMinutes || activity.duration || 0), 0);
  const filteredActivities = useMemo(() => filter === 'All' ? todayActivities : todayActivities.filter(activity => activity.category === filter), [todayActivities, filter]);
  const collapsedActivities = useMemo(() => (remainingActivities.length ? remainingActivities : todayActivities).slice(0, 3), [remainingActivities, todayActivities]);
  const displayedActivities = showAllMissions ? filteredActivities : collapsedActivities;
  const groupedActivities = useMemo(() => PERIODS.map(period => ({
    ...period,
    activities: displayedActivities.filter(activity => getMissionPeriod(activity) === period.id),
  })).filter(group => group.activities.length > 0), [displayedActivities]);
  const focus = todayActivities.find(activity => activity.id === activeTimer?.activityId) || remainingActivities[0] || null;
  const hasMissions = todayActivities.length > 0;
  const readyToHarvest = plots.filter(plot => plot.plant?.growth >= 100).length;
  const growingPlants = plots.filter(plot => plot.plant).length;
  const thirstyPlants=plots.filter(plot=>plot.plant&&Number(plot.plant.growth||0)<100).length;
  const emptyPlots=plots.filter(plot=>!plot.plant).length;
  const showDailyReturn = shouldShowDailyBrief({ state: dailyReturnState, visit: returnVisit, dateKey: today, enabled: dailyBriefEnabled });
  const showEveningReflection = shouldOfferEveningReflection({ state: dailyReturnState, dateKey: today, now: Date.now(), completedCount: completed, enabled: eveningReflectionEnabled });
  const selectedActivity = activities.find(activity => activity.id === selectedActivityId);
  const selectedTimer = activeTimer?.activityId === selectedActivityId ? activeTimer : null;
  const activeTimerActivity = activities.find(activity => activity.id === activeTimer?.activityId);
  const deleteTarget = activities.find(activity => activity.id === deleteTargetId);
  const activeElapsed = getElapsed(activeTimer, now);
  const activeTargetMs = Number(activeTimerActivity?.duration || 0) * 60 * 1000;
  const activeProgress = activeTimerActivity ? Math.min(100, (activeElapsed / Math.max(activeTargetMs, 1)) * 100) : 0;
  const weeklyFlow = useMemo(() => {
    const anchorDate = parseDateKey(today);
    const mondayOffset = (anchorDate.getDay() + 6) % 7;
    const monday = new Date(anchorDate);
    monday.setDate(anchorDate.getDate() - mondayOffset);
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(monday);
      date.setDate(monday.getDate() + index);
      const dateKey = formatDateKey(date);
      const count = activities.filter(activity => activityWasCompletedOn(activity, dateKey)).length;
      return {
        dateKey,
        label: new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(date).slice(0, 1),
        fullLabel: new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(date),
        count,
        isToday: dateKey === today,
        isFuture: date > anchorDate,
      };
    });
  }, [activities, today]);
  const weeklyCompleted = weeklyFlow.reduce((sum, day) => sum + day.count, 0);
  const weeklyActiveDays = weeklyFlow.filter(day => day.count > 0).length;
  const currentStreak = useMemo(() => {
    const anchorDate = parseDateKey(today);
    let streak = 0;
    for (let offset = 0; offset < 31; offset += 1) {
      const date = new Date(anchorDate);
      date.setDate(anchorDate.getDate() - offset);
      const dateKey = formatDateKey(date);
      if (!activities.some(activity => activityWasCompletedOn(activity, dateKey))) break;
      streak += 1;
    }
    return streak;
  }, [activities, today]);
  const previewPlants = plots.filter(plot => plot?.plant).slice(0, 3);
  const focusPlan = (remainingActivities.length ? remainingActivities : todayActivities).slice(0, 3);
  const hasTodayHistory = completed > 0 || weeklyCompleted > 0 || totalMinutes > 0 || readyToHarvest > 0;
  const gardenNextAction=readyToHarvest>0
    ? {label:`Collect ${readyToHarvest} harvest${readyToHarvest===1?'':'s'}`,icon:PackageOpen}
    : thirstyPlants>0&&waterDrops>0
      ? {label:`Water ${thirstyPlants===1?'a plant':`${thirstyPlants} plants`}`,icon:GlassWater}
      : emptyPlots>0&&seeds>0
        ? {label:'Plant a seed',icon:Sprout}
        : {label:'Open Garden',icon:Sprout};

  useEffect(() => {
    if (!activeTimerActivity || activeTimer?.status !== 'running') return;
    const key = `${activeTimerActivity.id}:${today}`;
    if (activeElapsed >= activeTargetMs && goalNoticeRef.current !== key) {
      goalNoticeRef.current = key;
      showNotice(`${activeTimerActivity.title} reached its required time.`);
    }
  }, [activeElapsed, activeTargetMs, activeTimerActivity, activeTimer?.status, today]);

  const awardCompletion = (id, metadata = {}, completionDate = today) => {
    const activity = activities.find(item => item.id === id);
    const completionKey = `${id}:${completionDate}`;
    if (!activity || activity.completedDate === completionDate || completionLocksRef.current.has(completionKey)) return false;
    completionLocksRef.current.add(completionKey);
    setActivities(items => items.map(item => item.id === id && item.completedDate !== completionDate
      ? { ...item, completedDate: completionDate, completionHistory: [...new Set([...(item.completionHistory || []), completionDate])], totalCompletions: (item.totalCompletions || 0) + 1, ...metadata }
      : item));
    const reward = Math.max(0, Number(activity.reward || 0));
    if (reward > 0) setCoins(value => value + reward);
    setWaterDrops(value => value + WATER_DROPS_PER_COMPLETION);
    setCompletionReward({title:activity.title,petals:reward,water:WATER_DROPS_PER_COMPLETION,id:`${completionKey}:${Date.now()}`});
    showNotice(`${activity.title} completed · +${reward} petals · +${WATER_DROPS_PER_COMPLETION} water`);
    return true;
  };

  const openActivity = activity => {
    if (activity.id === 'run-30') return onStartRun?.();
    if (activity.duration > 0) {
      if (activeTimer && activeTimer.activityId !== activity.id) {
        showNotice('Another mission timer is active. Finish or reset it first.');
        setSelectedActivityId(activeTimer.activityId);
        return;
      }
      setSelectedActivityId(activity.id);
      setNow(Date.now());
      return;
    }
    if (activity.verificationType === 'counter') {
      const targetCount = Number(activity.targetCount || 1);
      const count = Math.min(targetCount, getCounterProgress(activity, today) + 1);
      if (count >= targetCount) {
        awardCompletion(activity.id, { progressCount: count, progressDate: today, verification: 'In-app counter' });
      } else {
        setActivities(items => items.map(item => item.id === activity.id ? { ...item, progressCount: count, progressDate: today } : item));
        showNotice(`${activity.title}: ${count} of ${targetCount}`);
      }
    }
  };

  const startTimer = () => {
    if (!selectedActivity) return;
    const startedAt = Date.now();
    setNow(startedAt);
    goalNoticeRef.current = '';
    setTimer(createTimerState(selectedActivity.id, today, startedAt));
  };

  const pauseTimer = () => setTimer(current => {
    const currentDate = getLocalDateKey();
    if (!isTimerForDate(current, currentDate)) return null;
    if (current.status !== 'running') return current;
    const pausedAt = Date.now();
    return pauseTimerState(current, { now: pausedAt, dateKey: currentDate, interrupted: false });
  });

  const resumeTimer = () => setTimer(current => {
    const currentDate = getLocalDateKey();
    if (!isTimerForDate(current, currentDate)) return null;
    return resumeTimerState(current, { now: Date.now(), dateKey: currentDate });
  });

  const resetTimer = () => {
    setTimer(null);
    setNow(Date.now());
    goalNoticeRef.current = '';
  };

  const finishTimer = () => {
    if (!selectedActivity || !selectedTimer) return;
    const currentDate = getLocalDateKey();
    if (!isTimerForDate(selectedTimer, currentDate)) {
      setTimer(null);
      setSelectedActivityId(null);
      setNow(Date.now());
      return;
    }
    const elapsed = getElapsed(selectedTimer, Date.now(), currentDate);
    const targetMs = selectedActivity.duration * 60 * 1000;
    if (elapsed < targetMs) return;
    awardCompletion(selectedActivity.id, {
      verification: 'Florivow focus timer',
      actualMinutes: Math.max(selectedActivity.duration, Math.round(elapsed / 60000)),
      timedSessionMs: elapsed,
    }, currentDate);
    setTimer(null);
    setSelectedActivityId(null);
    goalNoticeRef.current = '';
  };

  const openNewMission = () => {
    setEditingId(null);
    setForm(emptyForm);
    setEditorOpen(true);
  };

  const openEditMission = activity => {
    if (activity.id === 'run-30') return;
    setEditingId(activity.id);
    setForm({
      title: activity.title || '',
      category: activity.category || 'Fitness',
      timeOfDay: getMissionPeriod(activity),
      scheduleType: activity.scheduleType || 'daily',
      verificationType: activity.verificationType === 'counter' ? 'counter' : 'timer',
      duration: Number(activity.duration || 20),
      targetCount: Number(activity.targetCount || 1),
      emoji: activity.emoji || '🌱',
      note: activity.note || '',
      image: activity.image || '',
    });
    setEditorOpen(true);
  };

  const saveMission = event => {
    event.preventDefault();
    if (!form.title.trim()) return;
    const verificationType = form.verificationType;
    const duration = verificationType === 'timer' ? Math.max(1, Number(form.duration) || 1) : 0;
    const targetCount = verificationType === 'counter' ? Math.max(1, Number(form.targetCount) || 1) : undefined;
    const scheduleType = form.scheduleType === 'once' ? 'once' : 'daily';
    const payload = {
      title: form.title.trim(),
      category: form.category,
      timeOfDay: form.timeOfDay,
      scheduleType,
      scheduledDate: scheduleType === 'once' ? today : null,
      verificationType,
      duration,
      targetCount,
      emoji: form.emoji || '🌱',
      image: form.image || '',
      note: form.note.trim() || 'Your custom mission',
      reward: getMissionReward({verificationType,duration,targetCount}),
    };

    if (editingId) {
      setActivities(items => items.map(activity => activity.id === editingId ? { ...activity, ...payload } : activity));
      showNotice('Mission changes saved.');
    } else {
      setActivities(items => [...items, {
        id: `custom-${Date.now()}`,
        ...payload,
        isCustom: true,
        completedDate: null,
        completionHistory: [],
        totalCompletions: 0,
        progressCount: 0,
        progressDate: null,
      }]);
      showNotice(scheduleType === 'once' ? 'One-time mission added for today.' : 'Repeating daily mission added.');
    }
    setEditorOpen(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const moveMission = (activity, direction) => {
    const period = getMissionPeriod(activity);
    const candidates = activities.filter(item => isScheduledForDate(item, today) && getMissionPeriod(item) === period);
    const currentIndex = candidates.findIndex(item => item.id === activity.id);
    const nextIndex = currentIndex + direction;
    if (currentIndex < 0 || nextIndex < 0 || nextIndex >= candidates.length) return;
    const firstId = candidates[currentIndex].id;
    const secondId = candidates[nextIndex].id;
    setActivities(items => {
      const copy = [...items];
      const firstPosition = copy.findIndex(item => item.id === firstId);
      const secondPosition = copy.findIndex(item => item.id === secondId);
      if (firstPosition < 0 || secondPosition < 0) return items;
      [copy[firstPosition], copy[secondPosition]] = [copy[secondPosition], copy[firstPosition]];
      return copy;
    });
    showNotice(direction < 0 ? 'Mission moved earlier.' : 'Mission moved later.');
  };

  const confirmDeleteMission = () => {
    if (!deleteTarget) return;
    if (activeTimer?.activityId === deleteTarget.id) resetTimer();
    setActivities(items => items.filter(activity => activity.id !== deleteTarget.id));
    setDeleteTargetId(null);
    showNotice('Mission deleted.');
  };

  const startReturnAction = () => {
    if (focus) openActivity(focus);
    else onNavigate?.('garden');
  };

  const dismissReturnCard = () => setDailyReturnState?.(current => dismissDailyBrief(current, today));
  const skipReflection = () => setDailyReturnState?.(current => dismissEveningReflection(current, today));
  const saveReflection = reflection => {
    setDailyReturnState?.(current => saveEveningReflection(current, { ...reflection, dateKey: today }));
    showNotice('Evening reflection saved. Tomorrow can begin gently.');
  };

  return (
    <>
      <DashboardTopBar
        className="today-hero-topbar"
        eyebrow={getGreeting(displayName)}
        title="Let’s grow something real today."
        subtitle="Small actions. Real progress. A life that blooms."
        coins={coins}
        waterDrops={waterDrops}
        seeds={seeds}
        action={isDemo && onCreateAccount ? (
          <button type="button" className="today-create-account" onClick={onCreateAccount}>
            <UserRoundPlus size={17}/> Create account
          </button>
        ) : null}
      />

      <WorkspacePage as="section" className="today-dashboard lumora-page-grid max-w-7xl p-5 md:p-10">
        <TodayWorkspaceTabs active="today" />
        <AnimatePresence>
          {notice && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="today-toast" role="status" aria-live="polite">
              <Check size={17}/><span>{notice}</span><button type="button" onClick={() => setNotice('')} aria-label="Dismiss notification"><X size={15}/></button>
            </motion.div>
          )}
        </AnimatePresence>

        {showDailyReturn && (
          <DailyReturnCard
            visit={returnVisit}
            displayName={displayName}
            focus={focus}
            remainingCount={remainingCount}
            readyToHarvest={readyToHarvest}
            previousPage={returnVisit?.previousPage}
            onStart={startReturnAction}
            onContinue={() => onNavigate?.(returnVisit?.previousPage)}
            onDismiss={dismissReturnCard}
          />
        )}

        {activeTimerActivity && (
          <section className="today-active-timer" aria-label="Active mission timer">
            <div className="today-active-timer-icon"><TimerReset size={20}/></div>
            <div className="today-active-timer-copy">
              <small>{activeTimer.status === 'running' ? 'Timer running' : 'Timer paused'}</small>
              <strong className="inline-flex items-center gap-2"><ActivityGlyph activity={activeTimerActivity} size={16}/>{activeTimerActivity.title}</strong>
            </div>
            <div className="today-active-timer-clock font-plex">{formatTime(activeElapsed)}</div>
            <div className="today-active-timer-progress"><i style={{ width: `${activeProgress}%` }}/></div>
            <div className="today-active-timer-actions">
              {activeTimer.status === 'running'
                ? <button type="button" onClick={pauseTimer}><Pause size={15}/> Pause</button>
                : <button type="button" onClick={resumeTimer}><Play size={15}/> Resume</button>}
              <button type="button" onClick={() => { setSelectedActivityId(activeTimerActivity.id); setNow(Date.now()); }}>Open timer <ChevronRight size={15}/></button>
            </div>
          </section>
        )}

        <AnimatePresence>{completionReward&&<RewardBridge key={completionReward.id} reward={completionReward} nextAction={gardenNextAction} onGarden={()=>onNavigate?.('garden')} onDismiss={()=>setCompletionReward(null)}/>}</AnimatePresence>

        <section className="today-overview-grid">
          <article className="today-at-glance-card">
            <div className="today-at-glance-copy">
              <small>Today at a glance</small>
              <h2>A gentle plan for {firstName}</h2>
              <p>Focus on progress, not perfection. Complete one honest mission and let your garden answer back.</p>
            </div>
            <div className="today-at-glance-visual" style={{ '--today-vitality': `${Math.max(0, Math.min(100, vitality))}%` }} aria-label={`Garden vitality ${vitality}%`}>
              <span><Sprout size={34}/></span>
              <div><b>{vitality}%</b><small>vitality</small></div>
            </div>
            <button type="button" onClick={startReturnAction}><Sprout size={16}/> Start next step <ArrowRight size={15}/></button>
          </article>

          <section className="today-focus-card">
            {focus && <figure className="today-focus-photo"><ActivityPhoto activity={focus} className="today-focus-photo-image" eager/><figcaption><span>Today’s focus</span><b>{focus.category}</b></figcaption></figure>}
            <div className="today-focus-copy">
              <span className="today-focus-kicker"><Sparkles size={14}/> Focus mission <span className="sr-only">Your next step</span></span>
              <h2>{focus ? <><span className="today-focus-emoji" aria-hidden="true"><ActivityGlyph activity={focus} size={29}/></span><span>{focus.title}</span></> : <span>{hasMissions ? 'Everything is complete' : 'Plan a gentle first step'}</span>}</h2>
              <p>{focus?.note || (hasMissions ? 'You have completed today’s plan. Your garden is ready for a quiet visit.' : 'Add one small mission that feels realistic today. You can always grow the plan later.')}</p>
              {focus ? (
                <button type="button" onClick={() => openActivity(focus)} className="today-focus-action">
                  {focus.id === 'run-30' ? <><Footprints size={18}/> Start verified run</> : focus.id===activeTimer?.activityId ? <><TimerReset size={18}/>{activeTimer.status==='running'?'Open running timer':'Resume focus session'}<ArrowRight size={17}/></> : focus.duration > 0 ? <><TimerReset size={18}/> Start focus session <span className="sr-only">Start {focus.duration}-minute session</span><ArrowRight size={17}/></> : <><GlassWater size={18}/> Add progress <ArrowRight size={17}/></>}
                </button>
              ) : hasMissions ? (
                <button type="button" onClick={() => onNavigate?.('garden')} className="today-focus-action"><Sprout size={18}/> Visit my garden <ArrowRight size={17}/></button>
              ) : (
                <button type="button" onClick={openNewMission} className="today-focus-action"><Plus size={18}/> Add my first mission <ArrowRight size={17}/></button>
              )}
              <div className="today-focus-summary" aria-label="Today summary">
                <span><Check size={15}/><b>{completed}/{todayActivities.length}</b> completed</span>
                <span><Clock3 size={15}/><b>{totalMinutes}m</b> focused</span>
                <span><Sprout size={15}/><b>{vitality}%</b> vitality</span>
              </div>
              {focus&&<div className="today-focus-reward-preview" aria-label="Reward for completing this mission"><span><Sparkles size={14}/>+{focus.reward} petals</span><span><GlassWater size={14}/>+{WATER_DROPS_PER_COMPLETION} water</span><small>Rewards go directly to your Garden.</small></div>}
            </div>
            <div className="today-focus-progress">
              <div className="today-focus-plan-list" aria-label="Focus plan">
                {focusPlan.length ? focusPlan.map((activity, index) => {
                  const done = activity.completedDate === today;
                  return <button type="button" key={activity.id} onClick={() => openActivity(activity)} disabled={done} className={done ? 'is-done' : index === 0 ? 'is-current' : ''}>
                    <span>{done ? <Check size={14}/> : index + 1}</span>
                    <div><b>{activity.title}</b><small>{activity.duration ? `${activity.duration} min focus` : `${getCounterProgress(activity, today)}/${activity.targetCount || 1} progress`}</small></div>
                    {!done && <ChevronRight size={15}/>} 
                  </button>;
                }) : <div className="today-focus-plan-empty"><Sprout size={22}/><b>Today is complete</b><small>Visit the garden and enjoy the progress you made.</small></div>}
              </div>
            </div>
          </section>

          <article className="today-garden-preview">
            <div className="today-garden-preview-sky" aria-hidden="true"><i/><i/><i/></div>
            <header><div><span><Sprout size={16}/></span><div><small>Your garden</small><b>{growingPlants ? `${growingPlants} plant${growingPlants === 1 ? '' : 's'} growing` : 'Ready for your first seed'}</b></div></div><button type="button" onClick={() => onNavigate?.('garden')}>Open <ChevronRight size={14}/></button></header>
            <div className={`today-garden-preview-plots ${previewPlants.length ? '' : 'is-empty'}`} aria-hidden="true">
              {previewPlants.length
                ? previewPlants.map((plot, index) => {
                  const plant = getSeedById(plot.plant?.id) || plot.plant;
                  return <span key={plot.id || index} style={{ '--preview-growth': `${Math.max(18, Number(plot.plant?.growth || 25))}%`, '--preview-delay': `${index * -1.1}s` }}><SeedArtwork seed={plant} variant="game" className="today-garden-preview-artwork"/></span>;
                })
                : Array.from({ length: 3 }, (_, index) => <span key={index}><i>+</i></span>)}
            </div>
            <footer><div><b>{readyToHarvest > 0 ? `${readyToHarvest} ready to harvest` : thirstyPlants&&waterDrops ? `${thirstyPlants} need water` : growingPlants ? 'Growing quietly' : 'Plant your first seed'}</b><small>{readyToHarvest > 0 ? 'Collect ripe produce in the Garden.' : thirstyPlants&&waterDrops ? `${waterDrops} water drop${waterDrops===1?' is':'s are'} ready to use.` : growingPlants ? 'Complete a mission to earn water.' : 'Open the Garden and choose an empty plot.'}</small></div><button type="button" onClick={() => onNavigate?.('garden')}>{gardenNextAction.label} <ArrowRight size={14}/></button></footer>
          </article>
        </section>

        {hasTodayHistory && (
        <section className="today-stat-grid" aria-label="Today highlights">
          <article><span className="is-challenge"><Trophy size={18}/></span><div><small>Daily challenge</small><b>{Math.min(completed, 5)} of 5 missions</b><i><em style={{ width: `${Math.min(100, completed / 5 * 100)}%` }}/></i></div></article>
          <article><span className="is-water"><GlassWater size={18}/></span><div><small>Water earned</small><b>{waterDrops} drops ready</b><p>Use them in your garden.</p></div></article>
          <article><span className="is-streak"><Flame size={18}/></span><div><small>Current rhythm</small><b>{currentStreak || weeklyActiveDays} day streak</b><p>{weeklyCompleted} actions this week.</p></div></article>
        </section>
        )}

        <section className="today-missions-section">
          <div className="today-section-head">
            <div>
              <p className="lumora-kicker">Your plan</p>
              <h2>{showAllMissions ? 'All missions' : 'Up next'}</h2>
              <p>{showAllMissions
                ? 'Review every mission, filter by category, or adjust a mission from its three-dot menu.'
                : remainingCount > 0
                  ? `Showing the next ${Math.min(3, remainingCount)} of ${remainingCount} remaining today.`
                  : 'Today’s plan is complete. You can still review finished missions or add something new.'}</p>
            </div>
            <div className="today-section-actions">
              <button type="button" onClick={openNewMission} className="lumora-primary-button"><Plus size={17}/> Add mission</button>
              <button type="button" onClick={() => { setShowAllMissions(value => !value); setFilter('All'); setOpenMissionMenuId(null); }} className="today-view-toggle">
                {showAllMissions ? 'Show next only' : 'View all missions'}
              </button>
            </div>
          </div>

          {showAllMissions && (
            <div className="today-filter-row" role="group" aria-label="Filter missions by category">
              {['All', 'Fitness', 'Learning', 'Mindfulness', 'Wellness', 'Recovery'].map(name => (
                <button type="button" key={name} onClick={() => setFilter(name)} className={filter === name ? 'is-active' : ''}>{name}</button>
              ))}
            </div>
          )}

          {groupedActivities.length === 0 ? (
            <EmptyState className="today-empty-state" icon={CalendarCheck} title="No missions in this view" description="Choose another category or add a custom mission for today." actionLabel="Add mission" onAction={openNewMission} />
          ) : groupedActivities.map(group => {
            const PeriodIcon = group.icon;
            const fullPeriodActivities = todayActivities.filter(activity => getMissionPeriod(activity) === group.id);
            return (
              <section className="today-period" key={group.id}>
                <header><span><PeriodIcon size={18}/></span><div><h3>{group.id}</h3><p>{group.note}</p></div><b>{fullPeriodActivities.filter(activity => activity.completedDate === today).length}/{fullPeriodActivities.length}</b></header>
                <div className="today-mission-grid">
                  {group.activities.map(activity => {
                    const done = activity.completedDate === today;
                    const Icon = categoryIcons[activity.category] || CalendarDays;
                    const activityTimer = activeTimer?.activityId === activity.id ? activeTimer : null;
                    const elapsed = getElapsed(activityTimer, now);
                    const timerProgress = activity.duration > 0 ? Math.min(100, elapsed / (activity.duration * 60000) * 100) : 0;
                    const count = getCounterProgress(activity, today);
                    const isOneTime = activity.scheduleType === 'once';
                    const canDelete = Boolean(activity.isCustom || String(activity.id).startsWith('custom-'));
                    const menuOpen = openMissionMenuId === activity.id;
                    const periodPosition = fullPeriodActivities.findIndex(item => item.id === activity.id);
                    const canMoveEarlier = periodPosition > 0;
                    const canMoveLater = periodPosition >= 0 && periodPosition < fullPeriodActivities.length - 1;
                    return (
                      <article key={activity.id} className={`today-mission-card ${done ? 'is-done' : ''} ${activityTimer ? 'has-timer' : ''} ${expandedMissionId === activity.id ? 'is-expanded' : ''}`}>
                        <button
                          type="button"
                          className="today-mission-card-main"
                          onClick={() => setExpandedMissionId(current => current === activity.id ? null : activity.id)}
                          aria-expanded={expandedMissionId === activity.id}
                          aria-controls={`today-mission-detail-${activity.id}`}
                        >
                          <span className="today-mission-photo-wrap"><ActivityPhoto activity={activity} className="today-mission-photo"/></span>
                          <span className="today-mission-content">
                            <span className="today-mission-tags"><span>{activity.category}</span><span>{isOneTime ? <><CalendarCheck size={12}/> Today only</> : <><Repeat2 size={12}/> Daily</>}</span></span>
                            <span className="today-mission-title-row"><h4>{activity.title}</h4><ChevronRight size={17}/></span>
                            <span className="today-mission-note">{activity.note}</span>
                            <span className="today-mission-meta"><span><Icon size={14}/>{activity.duration ? `${activity.duration} min` : `${count}/${activity.targetCount || 1}`}</span><span>+{activity.reward} petals · +1 water</span></span>
                            {activity.duration > 0 && !done && (
                              <span className="today-mission-timer-state">
                                <span><b className={activityTimer ? 'is-active' : ''}>{activityTimer ? `${activityTimer.status === 'running' ? 'Running' : 'Paused'} · ${formatTime(elapsed)}` : 'Ready when you are'}</b><span>{Math.round(timerProgress)}%</span></span>
                                <i><b style={{ width: `${timerProgress}%` }}/></i>
                              </span>
                            )}
                            {done && activity.verification && <span className="today-verification">✓ {activity.verification}{activity.actualMinutes ? ` · ${activity.actualMinutes} min` : ''}</span>}
                          </span>
                        </button>
                        <div className="today-mission-actions">
                          <button type="button" disabled={done} onClick={() => openActivity(activity)} className="today-mission-action">
                            {done ? <><Check size={17}/> Done today</> : activity.id === 'run-30' ? <><Footprints size={17}/> Start run</> : activity.duration > 0 ? activityTimer ? <><TimerReset size={17}/> Open timer</> : <><Play size={17}/> Start</> : <><GlassWater size={17}/> Add · {count}/{activity.targetCount || 1}</>}
                          </button>
                          <div className="today-mission-menu" data-mission-menu>
                            <button type="button" className="today-mission-menu-trigger" onClick={() => setOpenMissionMenuId(menuOpen ? null : activity.id)} aria-expanded={menuOpen} aria-controls={`mission-menu-${activity.id}`} aria-label={`More options for ${activity.title}`}><MoreHorizontal size={19}/></button>
                            {menuOpen && (
                              <div id={`mission-menu-${activity.id}`} className="today-mission-menu-popover" role="menu">
                                <button type="button" role="menuitem" disabled={!canMoveEarlier} onClick={() => { moveMission(activity, -1); setOpenMissionMenuId(null); }}><ArrowUp size={15}/> Move earlier</button>
                                <button type="button" role="menuitem" disabled={!canMoveLater} onClick={() => { moveMission(activity, 1); setOpenMissionMenuId(null); }}><ArrowDown size={15}/> Move later</button>
                                {activity.id !== 'run-30' && <button type="button" role="menuitem" onClick={() => { openEditMission(activity); setOpenMissionMenuId(null); }}><Edit3 size={15}/> Edit mission</button>}
                                {canDelete && <button type="button" role="menuitem" className="is-danger" onClick={() => { setDeleteTargetId(activity.id); setOpenMissionMenuId(null); }}><Trash2 size={15}/> Delete mission</button>}
                              </div>
                            )}
                          </div>
                        </div>
                        <AnimatePresence initial={false}>
                          {expandedMissionId === activity.id && <motion.div
                            id={`today-mission-detail-${activity.id}`}
                            className="today-mission-detail"
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: .22 }}
                          >
                            <div className="today-mission-detail-copy">
                              <small>Full mission</small>
                              <h5>{activity.title}</h5>
                              <p>{activity.note || 'Complete this mission to strengthen your routine and grow your garden.'}</p>
                            </div>
                            <div className="today-mission-detail-meta">
                              <span><CalendarDays size={16}/><small>Schedule</small><b>{isOneTime ? 'Today only' : `${getMissionPeriod(activity)} · Daily`}</b></span>
                              <span><Icon size={16}/><small>Proof</small><b>{activity.id === 'run-30' ? 'GPS activity' : activity.duration > 0 ? 'Focused timer' : 'In-app counter'}</b></span>
                              <span><Sprout size={16}/><small>Reward</small><b>{activity.reward} petals · 1 water</b></span>
                            </div>
                            <div className="today-mission-detail-actions">
                              <button type="button" disabled={done} onClick={() => openActivity(activity)} className="lumora-primary-button">
                                {done ? <><Check size={17}/> Completed today</> : activity.id === 'run-30' ? <><Footprints size={17}/> Start GPS activity</> : activity.duration > 0 ? <><Play size={17}/> Start mission</> : <><GlassWater size={17}/> Add progress</>}
                              </button>
                              {activity.id !== 'run-30' && <button type="button" className="lumora-secondary-button" onClick={() => openEditMission(activity)}><Edit3 size={16}/> Edit mission</button>}
                            </div>
                          </motion.div>}
                        </AnimatePresence>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}

          {!showAllMissions && todayActivities.length > 3 && (
            <button type="button" className="today-view-all-footer" onClick={() => setShowAllMissions(true)}>View all {todayActivities.length} missions <ArrowRight size={16}/></button>
          )}
        </section>

        {showEveningReflection && <EveningReflectionCard onSave={saveReflection} onSkip={skipReflection}/>}

      </WorkspacePage>

      <AnimatePresence>
        {selectedActivity && <TimerModal activity={selectedActivity} timer={selectedTimer} now={now} onClose={() => setSelectedActivityId(null)} onStart={startTimer} onPause={pauseTimer} onResume={resumeTimer} onReset={resetTimer} onFinish={finishTimer}/>} 
        {editorOpen && <MissionEditor mode={editingId ? 'edit' : 'add'} form={form} setForm={setForm} isGps={false} onClose={() => { setEditorOpen(false); setEditingId(null); }} onSubmit={saveMission}/>} 
        {deleteTarget && <DeleteMissionDialog activity={deleteTarget} onClose={() => setDeleteTargetId(null)} onConfirm={confirmDeleteMission}/>} 
      </AnimatePresence>
    </>
  );
}
