import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Archive,
  ArchiveRestore,
  BookOpen,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronUp,
  Clock3,
  Edit3,
  Flame,
  Flower2,
  Footprints,
  Gauge,
  ImagePlus,
  Leaf,
  ListFilter,
  Minus,
  MoonStar,
  MoreHorizontal,
  Pause,
  Play,
  Plus,
  Repeat2,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Sprout,
  Target,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { STAGES, getHabitVerificationType } from '../data';
import { getLocalDateKey } from '../utils';
import { DashboardCard, DashboardModal, DashboardTopBar, EmptyState, TodayWorkspaceTabs, WorkspacePage } from './DashboardUI';
import { useAccessibleDialog } from '../hooks';
import { getActivityImage } from '../activityVisuals.js';
import { resizeProfileImage } from '../profileSettings';

const DAY_CODES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const CATEGORY_OPTIONS = ['Mindfulness', 'Fitness', 'Learning', 'Wellness', 'Recovery', 'Other'];
const VERIFICATION_OPTIONS = [
  { id: 'timer', label: 'Focused timer', helper: 'The full session must finish.', Icon: Clock3, reward: '15 petals + water' },
  { id: 'gps', label: 'GPS movement', helper: 'Florivow Run Tracker verifies movement.', Icon: Footprints, reward: 'Verified run rewards' },
  { id: 'counter', label: 'Count target', helper: 'Increment a measurable daily total.', Icon: Gauge, reward: '10 petals + water' },
  { id: 'reflection', label: 'Saved reflection', helper: 'A short written entry proves completion.', Icon: Edit3, reward: '10 petals + water' },
  { id: 'manual', label: 'Manual confirmation', helper: 'For habits that cannot be measured.', Icon: Check, reward: '5 petals · limited' },
];

const CATEGORY_META = {
  Mindfulness: { emoji: '🪷' },
  Fitness: { emoji: '🏃' },
  Learning: { emoji: '📚' },
  Wellness: { emoji: '💧' },
  Recovery: { emoji: '🌙' },
  Other: { emoji: '🌱' },
};

const CATEGORY_ICONS = {
  Mindfulness: Flower2,
  Fitness: Footprints,
  Learning: BookOpen,
  Wellness: Leaf,
  Recovery: MoonStar,
  Other: Sprout,
};

function getTodayCode() {
  const day = new Date().getDay();
  return DAY_CODES[(day + 6) % 7];
}

function normaliseCategory(habit) {
  const raw = String(habit.category || '').toLowerCase();
  if (raw.includes('mind')) return 'Mindfulness';
  if (raw.includes('body') || raw.includes('fitness') || raw.includes('move')) return 'Fitness';
  if (raw.includes('grow') || raw.includes('learn')) return 'Learning';
  if (raw.includes('rest') || raw.includes('sleep') || raw.includes('recover')) return 'Recovery';
  if (raw.includes('well')) return 'Wellness';
  return CATEGORY_OPTIONS.includes(habit.category) ? habit.category : 'Other';
}

function normaliseHabit(habit) {
  const category = normaliseCategory(habit);
  const verificationType = getHabitVerificationType(habit);
  const meta = CATEGORY_META[category] || CATEGORY_META.Other;
  return {
    ...habit,
    category,
    emoji: habit.emoji || meta.emoji,
    description: habit.description || 'A deliberate routine that becomes visible through consistent proof.',
    // The shared resolver preserves user uploads and replaces old botanical
    // thumbnails with the matching activity photograph.
    image: getActivityImage(habit),
    scheduledDays: Array.isArray(habit.scheduledDays) && habit.scheduledDays.length ? habit.scheduledDays : DAY_CODES,
    reminderTime: habit.reminderTime || '08:00',
    verificationType,
    targetMinutes: Math.max(1, Number(habit.targetMinutes || (verificationType === 'timer' ? 10 : 1))),
    targetCount: Math.max(1, Number(habit.targetCount || 8)),
    archived: Boolean(habit.archived),
  };
}

function formatSchedule(days) {
  if (!days?.length) return 'No scheduled days';
  if (days.length === 7) return 'Every day';
  if (days.join(',') === 'Mon,Tue,Wed,Thu,Fri') return 'Weekdays';
  if (days.join(',') === 'Sat,Sun') return 'Weekends';
  return days.join(' · ');
}

function verificationMeta(type) {
  return VERIFICATION_OPTIONS.find(option => option.id === type) || VERIFICATION_OPTIONS.at(-1);
}

function reindexHabits(items) {
  let visibleIndex = 0;
  return items.map(item => {
    if (item.archived) return item;
    visibleIndex += 1;
    return { ...item, index: String(visibleIndex).padStart(2, '0') };
  });
}

function Stat({ Icon, label, value, sub }) {
  return (
    <DashboardCard className="habits-stat-card">
      <span className="habits-stat-icon"><Icon size={18} /></span>
      <div><strong>{value}</strong><b>{label}</b><p>{sub}</p></div>
    </DashboardCard>
  );
}

function ModalShell({ children, titleId, descriptionId, onClose, size = 'max-w-2xl' }) {
  const panelRef = useRef(null);

  useAccessibleDialog({ containerRef: panelRef, onClose });

  return (
    <motion.div className="dashboard-modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={onClose}>
      <motion.div
        ref={panelRef}
        tabIndex={-1}
        initial={{ y: 24, scale: .985 }}
        animate={{ y: 0, scale: 1 }}
        exit={{ y: 18, scale: .985 }}
        transition={{ duration: .24 }}
        onMouseDown={event => event.stopPropagation()}
        className={`w-full ${size}`}
      >
        <DashboardModal labelledBy={titleId} describedBy={descriptionId} className="habits-modal-shell">{children}</DashboardModal>
      </motion.div>
    </motion.div>
  );
}

function HabitEditor({ habit, onClose, onSave }) {
  const initial = normaliseHabit(habit || {
    id: '',
    title: '',
    category: 'Mindfulness',
    description: '',
    scheduledDays: DAY_CODES,
    reminderTime: '08:00',
    verificationType: 'timer',
    targetMinutes: 10,
    targetCount: 8,
  });
  const [form, setForm] = useState(initial);
  const [error, setError] = useState('');
  const [imageError, setImageError] = useState('');
  const [imageBusy, setImageBusy] = useState(false);
  const imageInputRef = useRef(null);
  const setField = (field, value) => setForm(current => ({ ...current, [field]: value }));
  const selectedVerification = verificationMeta(form.verificationType);

  const handleImageFile = async event => {
    const file = event.target.files?.[0];
    if (!file) return;
    setImageBusy(true);
    setImageError('');
    try {
      setField('image', await resizeProfileImage(file, 900));
    } catch (uploadError) {
      setImageError(uploadError instanceof Error ? uploadError.message : 'The image could not be added.');
    } finally {
      setImageBusy(false);
      event.target.value = '';
    }
  };

  const toggleDay = day => {
    setForm(current => ({
      ...current,
      scheduledDays: current.scheduledDays.includes(day)
        ? current.scheduledDays.filter(item => item !== day)
        : DAY_CODES.filter(item => [...current.scheduledDays, day].includes(item)),
    }));
  };

  const submit = event => {
    event.preventDefault();
    const title = form.title.trim();
    if (title.length < 2) {
      setError('Give this habit a clear name.');
      return;
    }
    if (!form.scheduledDays.length) {
      setError('Choose at least one active day.');
      return;
    }
    const meta = CATEGORY_META[form.category] || CATEGORY_META.Other;
    onSave({
      ...form,
      id: form.id || `habit-${Date.now()}`,
      title,
      description: form.description.trim() || 'A deliberate routine that becomes visible through consistent proof.',
      emoji: form.emoji || meta.emoji,
      image: form.image || meta.image,
      targetMinutes: Math.max(1, Number(form.targetMinutes || 1)),
      targetCount: Math.max(1, Number(form.targetCount || 1)),
      stage: Number(form.stage || 0),
      streak: Number(form.streak || 0),
      completionHistory: Array.isArray(form.completionHistory) ? form.completionHistory : [],
      lastCompletedDate: form.lastCompletedDate || null,
      completedToday: Boolean(form.completedToday),
      archived: Boolean(form.archived),
    });
  };

  return (
    <ModalShell titleId="habit-editor-title" descriptionId="habit-editor-description" onClose={onClose} size="max-w-3xl">
      <form onSubmit={submit}>
        <div className="habits-modal-head">
          <div><p className="lumora-kicker">Habit settings</p><h2 id="habit-editor-title">{habit ? 'Edit this ritual' : 'Create a new ritual'}</h2><p id="habit-editor-description">Choose when it appears and what evidence should count.</p></div>
          <button type="button" className="lumora-icon-button" onClick={onClose} aria-label="Close habit editor"><X size={18} /></button>
        </div>

        <div className="habits-form-grid">
          <label className="habits-field habits-field-wide"><span>Habit name</span><input value={form.title} onChange={event => { setField('title', event.target.value); setError(''); }} placeholder="Morning meditation" /></label>
          <label className="habits-field"><span>Category</span><select value={form.category} onChange={event => setField('category', event.target.value)}>{CATEGORY_OPTIONS.map(option => <option key={option}>{option}</option>)}</select></label>
          <label className="habits-field"><span>Reminder</span><input type="time" value={form.reminderTime} onChange={event => setField('reminderTime', event.target.value)} /></label>
          <label className="habits-field habits-field-wide"><span>Description</span><textarea value={form.description} onChange={event => setField('description', event.target.value)} placeholder="What does showing up for this habit look like?" rows={3} /></label>
          <div className="habit-image-field habits-field-wide">
            <div className="habit-image-preview">{form.image ? <img src={form.image} alt="Habit preview" /> : <ImagePlus size={25}/>}</div>
            <div>
              <b>Habit picture</b>
              <p>Paste an image link or upload a photo from your device.</p>
              <div className="habit-image-controls">
                <input type="url" value={form.image || ''} onChange={event => { setImageError(''); setField('image', event.target.value); }} placeholder="Paste image URL" aria-label="Habit image URL" />
                <button type="button" onClick={() => imageInputRef.current?.click()} disabled={imageBusy}><Upload size={16}/>{imageBusy ? 'Adding…' : 'Upload'}</button>
                {form.image && <button type="button" className="is-clear" onClick={() => setField('image', '')}>Remove</button>}
              </div>
              <input ref={imageInputRef} type="file" accept="image/*" hidden onChange={handleImageFile}/>
              {imageError && <small role="alert">{imageError}</small>}
            </div>
          </div>
        </div>

        <fieldset className="habits-fieldset"><legend>Active days</legend><div className="habits-day-picker">{DAY_CODES.map(day => <button key={day} type="button" aria-pressed={form.scheduledDays.includes(day)} className={form.scheduledDays.includes(day) ? 'is-selected' : ''} onClick={() => toggleDay(day)}>{day}</button>)}</div></fieldset>

        <fieldset className="habits-fieldset"><legend>Proof method</legend><div className="habits-verification-grid">{VERIFICATION_OPTIONS.map(option => <button key={option.id} type="button" className={form.verificationType === option.id ? 'is-selected' : ''} aria-pressed={form.verificationType === option.id} onClick={() => setField('verificationType', option.id)}><option.Icon size={18} /><span><b>{option.label}</b><small>{option.helper}</small></span></button>)}</div></fieldset>

        <div className="habits-target-row">
          {form.verificationType === 'timer' && <label className="habits-field"><span>Session length</span><div className="habits-number-input"><input type="number" min="1" max="180" value={form.targetMinutes} onChange={event => setField('targetMinutes', event.target.value)} /><em>minutes</em></div></label>}
          {form.verificationType === 'counter' && <label className="habits-field"><span>Daily target</span><div className="habits-number-input"><input type="number" min="1" max="999" value={form.targetCount} onChange={event => setField('targetCount', event.target.value)} /><em>counts</em></div></label>}
          <div className="habits-reward-note"><selectedVerification.Icon size={18} /><div><b>{selectedVerification.reward}</b><p>{selectedVerification.helper}</p></div></div>
        </div>

        {error && <p className="habits-form-error" role="alert">{error}</p>}
        <div className="habits-modal-actions"><button type="button" className="lumora-secondary-button" onClick={onClose}>Cancel</button><button type="submit" className="lumora-primary-button"><Save size={16} /> {habit ? 'Save changes' : 'Create habit'}</button></div>
      </form>
    </ModalShell>
  );
}

function VerificationModal({ habit, onClose, onComplete, onStartRun }) {
  const type = habit.verificationType;
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [count, setCount] = useState(0);
  const [reflection, setReflection] = useState('');
  const targetSeconds = Math.max(60, habit.targetMinutes * 60);
  const timerReady = elapsed >= targetSeconds;
  const counterReady = count >= habit.targetCount;
  const reflectionReady = reflection.trim().length >= 12;

  useEffect(() => {
    if (!running || timerReady) return undefined;
    const interval = window.setInterval(() => setElapsed(value => Math.min(targetSeconds, value + 1)), 1000);
    return () => window.clearInterval(interval);
  }, [running, targetSeconds, timerReady]);

  useEffect(() => {
    if (timerReady) setRunning(false);
  }, [timerReady]);

  if (type === 'gps') {
    return (
      <ModalShell titleId="habit-proof-title" descriptionId="habit-proof-description" onClose={onClose} size="max-w-lg">
        <div className="habits-modal-head"><div><p className="lumora-kicker">GPS verification</p><h2 id="habit-proof-title">Track real movement</h2><p id="habit-proof-description">Florivow’s Run Tracker checks time, distance, movement ratio and GPS quality.</p></div><button type="button" className="lumora-icon-button" onClick={onClose} aria-label="Close"><X size={18} /></button></div>
        <div className="habits-proof-hero"><Footprints size={30} /><div><b>{habit.title}</b><p>A verified workout will complete the first active GPS habit scheduled today.</p></div></div>
        <div className="habits-modal-actions"><button type="button" className="lumora-secondary-button" onClick={onClose}>Cancel</button><button type="button" className="lumora-primary-button" onClick={() => { onClose(); onStartRun(); }}><Play size={16} /> Open Run Tracker</button></div>
      </ModalShell>
    );
  }

  const complete = () => {
    if (type === 'timer' && !timerReady) return;
    if (type === 'counter' && !counterReady) return;
    if (type === 'reflection' && !reflectionReady) return;
    onComplete(habit.id, type, type === 'reflection' ? { reflection: reflection.trim() } : type === 'counter' ? { count } : type === 'timer' ? { seconds: elapsed } : { confirmed: true });
    onClose();
  };

  return (
    <ModalShell titleId="habit-proof-title" descriptionId="habit-proof-description" onClose={onClose} size="max-w-lg">
      <div className="habits-modal-head"><div><p className="lumora-kicker">Complete with proof</p><h2 id="habit-proof-title">{habit.title}</h2><p id="habit-proof-description">{verificationMeta(type).helper}</p></div><button type="button" className="lumora-icon-button" onClick={onClose} aria-label="Close"><X size={18} /></button></div>

      {type === 'timer' && <div className="habits-timer-panel"><div className="habits-timer-value">{String(Math.floor(elapsed / 60)).padStart(2, '0')}:{String(elapsed % 60).padStart(2, '0')}</div><p>Target · {habit.targetMinutes} minute{habit.targetMinutes === 1 ? '' : 's'}</p><div className="habits-timer-track"><span style={{ width: `${Math.min(100, (elapsed / targetSeconds) * 100)}%` }} /></div><div className="habits-timer-controls"><button type="button" onClick={() => setRunning(value => !value)}>{running ? <Pause size={17} /> : <Play size={17} />}{running ? 'Pause' : elapsed ? 'Resume' : 'Start session'}</button><button type="button" onClick={() => { setRunning(false); setElapsed(0); }}><RotateCcw size={17} /> Reset</button></div></div>}

      {type === 'counter' && <div className="habits-counter-panel"><p>Today’s measured total</p><strong>{count}<small> / {habit.targetCount}</small></strong><div><button type="button" onClick={() => setCount(value => Math.max(0, value - 1))} aria-label="Decrease count"><Minus /></button><button type="button" onClick={() => setCount(value => Math.min(habit.targetCount, value + 1))} aria-label="Increase count"><Plus /></button></div></div>}

      {type === 'reflection' && <label className="habits-reflection-field"><span>Write one honest reflection</span><textarea value={reflection} onChange={event => setReflection(event.target.value)} placeholder="What did you do, notice, or learn?" rows={5} /><small>{reflection.trim().length}/12 minimum characters</small></label>}

      {type === 'manual' && <div className="habits-manual-note"><ShieldCheck size={22} /><div><b>Manual confirmation is lower trust</b><p>Use this only when the habit cannot be measured. It earns a smaller reward than verified proof.</p></div></div>}

      <div className="habits-modal-actions"><button type="button" className="lumora-secondary-button" onClick={onClose}>Cancel</button><button type="button" className="lumora-primary-button" onClick={complete} disabled={(type === 'timer' && !timerReady) || (type === 'counter' && !counterReady) || (type === 'reflection' && !reflectionReady)}><Check size={16} /> Complete habit</button></div>
    </ModalShell>
  );
}

function HabitRow({ habit, isOpen, onToggle, onEdit, onArchive, onDelete, onMove, onVerify }) {
  const stage = STAGES[Math.min(STAGES.length - 1, habit.stage || 0)];
  const meta = verificationMeta(habit.verificationType);
  const completed = habit.lastCompletedDate === getLocalDateKey();
  const scheduledToday = habit.scheduledDays.includes(getTodayCode());
  const history = new Set(habit.completionHistory || []);
  const recentDays = Array.from({ length: 7 }, (_, offset) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - offset));
    const key = getLocalDateKey(date);
    return { key, label: DAY_CODES[(date.getDay() + 6) % 7], complete: history.has(key) };
  });
  const CategoryIcon = CATEGORY_ICONS[habit.category] || Sprout;
  const progress = completed ? 100 : 0;
  const duration = habit.targetMinutes ? `${habit.targetMinutes} min` : habit.targetCount ? `${habit.targetCount} target` : 'Daily';
  const reward = meta.reward.replace(' petals', ' petals').replace('Verified run rewards', '18 petals + 1 water');
  const activityImage = getActivityImage(habit);

  return (
    <article className={`habit-manager-row habit-list-card ${isOpen ? 'is-open' : ''} ${completed ? 'is-complete' : ''}`}>
      <div className="habit-list-summary">
        <button type="button" className="habit-list-info" onClick={onToggle} aria-expanded={isOpen}>
          <span className="habit-card-image"><img src={activityImage} alt={`${habit.title} activity`} loading="lazy" decoding="async" /></span>
          <span className="habit-list-copy">
            <span className="habit-list-badges"><small>{habit.category}</small><small><Repeat2 size={11} /> {formatSchedule(habit.scheduledDays)}</small></span>
            <b>{habit.title}</b>
            <em>{habit.description}</em>
            <span className="habit-list-reward"><meta.Icon size={14} /> {duration} <i>·</i> {reward}</span>
            <span className="habit-list-progress-label"><span>{completed ? 'Completed for today' : 'Ready when you are'}</span><strong>{progress}%</strong></span>
            <span className="habit-list-progress"><span style={{ width: `${progress}%` }} /></span>
          </span>
        </button>

        <div className="habit-list-actions">
          <button type="button" className="habit-card-start" disabled={completed || habit.archived} onClick={onVerify}>{completed ? <><Check size={16}/> Done</> : typeActionLabel(habit.verificationType)}</button>
          <button type="button" className="habit-list-menu" onClick={onToggle} aria-label={`Open ${habit.title} options`} aria-expanded={isOpen}><MoreHorizontal size={20} /></button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {isOpen && <motion.div className="habit-manager-detail" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: .28 }}>
          <div className="habit-detail-media">
            <img src={activityImage} alt={`${habit.title} activity`} loading="lazy" decoding="async" />
            <div>
              <span><CategoryIcon size={22}/></span>
              <small>Current habit</small>
              <b>{habit.title}</b>
              <em><Sprout size={13}/> {stage.name} garden stage</em>
            </div>
          </div>
          <div className="habit-detail-content">
            <div className="habit-detail-description"><small>Full description</small><p>{habit.description}</p></div>
            <div className="habit-detail-week"><div><small>Last seven days</small><b>{recentDays.filter(day => day.complete).length}/7 completed</b></div><div>{recentDays.map(day => <span key={day.key} className={day.complete ? 'is-complete' : ''} title={`${day.label}: ${day.complete ? 'completed' : 'not completed'}`}>{day.complete ? <Check size={12} /> : day.label.slice(0, 1)}</span>)}</div></div>
            <div className="habit-detail-meta"><span><Repeat2 size={15} /> {formatSchedule(habit.scheduledDays)}</span><span><Clock3 size={15} /> Reminder {habit.reminderTime}</span><span><meta.Icon size={15} /> {meta.reward}</span></div>
            {!scheduledToday && !completed && <p className="habit-offday-note">This ritual is not scheduled today. You can still complete it as an optional action.</p>}
            <div className="habit-detail-actions">
              <button type="button" className="lumora-primary-button" disabled={completed || habit.archived} onClick={onVerify}>{completed ? <><Check size={16} /> Completed today</> : typeActionLabel(habit.verificationType)}</button>
              <div className="habit-secondary-actions">
                <button type="button" onClick={onEdit}><Edit3 size={15} /> Edit</button>
                <button type="button" onClick={() => onMove(-1)} aria-label="Move habit earlier"><ChevronUp size={15} /> Earlier</button>
                <button type="button" onClick={() => onMove(1)} aria-label="Move habit later"><ChevronDown size={15} /> Later</button>
                <button type="button" onClick={onArchive}>{habit.archived ? <ArchiveRestore size={15} /> : <Archive size={15} />}{habit.archived ? 'Restore' : 'Archive'}</button>
                <button type="button" className="is-danger" onClick={onDelete}><Trash2 size={15} /> Delete</button>
              </div>
            </div>
          </div>
        </motion.div>}
      </AnimatePresence>
    </article>
  );
}

function typeActionLabel(type) {
  if (type === 'gps') return <><Footprints size={16} /> Start GPS activity</>;
  if (type === 'timer') return <><Clock3 size={16} /> Start focused timer</>;
  if (type === 'counter') return <><Gauge size={16} /> Update today’s count</>;
  if (type === 'reflection') return <><Edit3 size={16} /> Write reflection</>;
  return <><Check size={16} /> Confirm completion</>;
}

export default function HabitsPage({ habits, setHabits, activeId, setActiveId, onComplete, onStartRun, coins, seeds, waterDrops }) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('active');
  const [proofFilter, setProofFilter] = useState('all');
  const [editorHabit, setEditorHabit] = useState(undefined);
  const [editorOpen, setEditorOpen] = useState(false);
  const [verificationHabit, setVerificationHabit] = useState(null);
  const [deleteHabit, setDeleteHabit] = useState(null);
  const [guideOpen, setGuideOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const today = getLocalDateKey();
  const normalisedHabits = useMemo(() => habits.map(normaliseHabit), [habits]);
  const activeHabits = normalisedHabits.filter(habit => !habit.archived);
  const completed = activeHabits.filter(habit => habit.lastCompletedDate === today).length;
  const best = Math.max(...activeHabits.map(habit => habit.streak || 0), 0);
  const consistency = activeHabits.length ? Math.round(activeHabits.reduce((total, habit) => total + Math.min(7, habit.completionHistory?.length || 0), 0) / (activeHabits.length * 7) * 100) : 0;

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(''), 2800);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const filtered = useMemo(() => normalisedHabits.filter(habit => {
    const searchMatch = `${habit.title} ${habit.category} ${habit.description}`.toLowerCase().includes(query.trim().toLowerCase());
    const statusMatch = filter === 'all' || (filter === 'active' ? !habit.archived : habit.archived);
    const proofMatch = proofFilter === 'all' || habit.verificationType === proofFilter;
    return searchMatch && statusMatch && proofMatch;
  }), [filter, normalisedHabits, proofFilter, query]);

  const saveHabit = nextHabit => {
    setHabits(current => {
      const exists = current.some(item => item.id === nextHabit.id);
      const next = exists ? current.map(item => item.id === nextHabit.id ? nextHabit : item) : [...current, nextHabit];
      return reindexHabits(next);
    });
    setActiveId(nextHabit.id);
    setEditorOpen(false);
    setEditorHabit(undefined);
    setNotice(editorHabit ? 'Habit settings updated.' : 'New habit planted.');
  };

  const archiveHabit = habit => {
    setHabits(current => reindexHabits(current.map(item => item.id === habit.id ? { ...item, archived: !habit.archived } : item)));
    setNotice(habit.archived ? 'Habit restored.' : 'Habit archived.');
  };

  const removeHabit = habit => {
    setHabits(current => reindexHabits(current.filter(item => item.id !== habit.id)));
    setDeleteHabit(null);
    setNotice('Habit deleted from this device.');
  };

  const moveHabit = (habit, direction) => {
    setHabits(current => {
      const next = [...current];
      const index = next.findIndex(item => item.id === habit.id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      return reindexHabits(next);
    });
  };

  const finishHabit = (id, type, proof) => {
    onComplete(id, type, proof);
    setNotice(type === 'manual' ? 'Habit completed with a limited manual reward.' : 'Progress saved. Your garden earned water.');
  };

  const action = <button type="button" className="lumora-primary-button" onClick={() => { setEditorHabit(undefined); setEditorOpen(true); }}><Plus size={16} /> New habit</button>;

  return <>
    <DashboardTopBar eyebrow="Habit greenhouse" title="Build rituals that can be proved." subtitle="Create long-term routines, choose their schedule, and decide what evidence should count." coins={coins} seeds={seeds} waterDrops={waterDrops} action={action} />

    <WorkspacePage className="lumora-page-grid dashboard-content-width habits-page-shell">
      <TodayWorkspaceTabs active="habits" />
      <section className="habits-stats-grid">
        <Stat Icon={Target} label="Active habits" value={activeHabits.length} sub={`${normalisedHabits.filter(habit => habit.archived).length} archived`} />
        <Stat Icon={Leaf} label="Completed today" value={`${completed}/${activeHabits.length || 0}`} sub="Progress saved for today" />
        <Stat Icon={Flame} label="Best streak" value={`${best} days`} sub="Longest current chain" />
        <Stat Icon={ShieldCheck} label="7-day consistency" value={`${consistency}%`} sub="Across active rituals" />
      </section>

      <section className="habits-workspace">
        <div className="habits-toolbar">
          <div><p className="lumora-kicker">Daily habits</p><h2>Your routines, clearly organised.</h2><p>Start a habit from its row or open the menu for history, editing and settings.</p></div>
          <div className="habits-toolbar-controls">
            <label className="habits-search"><Search size={17} /><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search habits" /></label>
            <label className="habits-select"><ListFilter size={16} /><select value={proofFilter} onChange={event => setProofFilter(event.target.value)}><option value="all">All proof methods</option>{VERIFICATION_OPTIONS.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}</select></label>
          </div>
        </div>

        <div className="habits-filter-tabs" role="group" aria-label="Filter habits by status"><button type="button" aria-pressed={filter === 'active'} className={filter === 'active' ? 'is-active' : ''} onClick={() => setFilter('active')}>Active <span>{activeHabits.length}</span></button><button type="button" aria-pressed={filter === 'archived'} className={filter === 'archived' ? 'is-active' : ''} onClick={() => setFilter('archived')}>Archived <span>{normalisedHabits.length - activeHabits.length}</span></button><button type="button" aria-pressed={filter === 'all'} className={filter === 'all' ? 'is-active' : ''} onClick={() => setFilter('all')}>All <span>{normalisedHabits.length}</span></button><button type="button" className="habits-guide-button" onClick={() => setGuideOpen(true)}><ShieldCheck size={16} /> Reward rules</button></div>

        <div className="habit-manager-list">
          {filtered.length ? filtered.map(habit => <HabitRow key={habit.id} habit={habit} isOpen={activeId === habit.id} onToggle={() => setActiveId(activeId === habit.id ? null : habit.id)} onEdit={() => { setEditorHabit(habit); setEditorOpen(true); }} onArchive={() => archiveHabit(habit)} onDelete={() => setDeleteHabit(habit)} onMove={direction => moveHabit(habit, direction)} onVerify={() => setVerificationHabit(habit)} />) : <EmptyState className="habits-empty-state" icon={Sparkles} title="No habits found" description="Try another filter or plant a new ritual." actionLabel="Create habit" onAction={() => { setEditorHabit(undefined); setEditorOpen(true); }} />}
        </div>
      </section>
    </WorkspacePage>

    <AnimatePresence>
      {editorOpen && <HabitEditor habit={editorHabit} onClose={() => { setEditorOpen(false); setEditorHabit(undefined); }} onSave={saveHabit} />}
      {verificationHabit && <VerificationModal habit={verificationHabit} onClose={() => setVerificationHabit(null)} onComplete={finishHabit} onStartRun={onStartRun} />}
      {deleteHabit && <ModalShell titleId="delete-habit-title" descriptionId="delete-habit-description" onClose={() => setDeleteHabit(null)} size="max-w-md"><div className="habits-modal-head"><div><p className="lumora-kicker is-danger">Permanent deletion</p><h2 id="delete-habit-title">Delete “{deleteHabit.title}”?</h2><p id="delete-habit-description">Its streak and completion history will be removed from this browser.</p></div><button type="button" className="lumora-icon-button" onClick={() => setDeleteHabit(null)}><X size={18} /></button></div><div className="habits-modal-actions"><button type="button" className="lumora-secondary-button" onClick={() => setDeleteHabit(null)}>Keep habit</button><button type="button" className="lumora-danger-button" onClick={() => removeHabit(deleteHabit)}><Trash2 size={16} /> Delete permanently</button></div></ModalShell>}
      {guideOpen && <ModalShell titleId="reward-guide-title" descriptionId="reward-guide-description" onClose={() => setGuideOpen(false)} size="max-w-xl"><div className="habits-modal-head"><div><p className="lumora-kicker">Proof hierarchy</p><h2 id="reward-guide-title">How completion should count</h2><p id="reward-guide-description">Stronger evidence earns stronger garden rewards.</p></div><button type="button" className="lumora-icon-button" onClick={() => setGuideOpen(false)}><X size={18} /></button></div><div className="habits-guide-list">{VERIFICATION_OPTIONS.map(option => <div key={option.id}><span><option.Icon size={18} /></span><div><b>{option.label}</b><p>{option.helper}</p></div><strong>{option.reward}</strong></div>)}</div></ModalShell>}
    </AnimatePresence>

    <AnimatePresence>{notice && <motion.div className="dashboard-toast" role="status" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}><Check size={16} /> {notice}</motion.div>}</AnimatePresence>
  </>;
}
