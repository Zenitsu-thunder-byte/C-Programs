import { BarChart3, Droplets, Leaf, Radar, ShieldCheck, Sprout, Target, Trophy } from 'lucide-react';
import {
  GARDEN_PLOT_COUNT,
  PROGRESS_HEATMAP_DAYS,
  PROTECTED_RUN_REQUIRES_GPS,
  WATER_DROPS_PER_COMPLETION,
} from '../../productConfig.js';

export const STAGE_COPY = [
  {
    eyebrow: 'Stage 01 · The beginning',
    title: 'Every change begins underground.',
    body: 'A tiny intention lands quietly in good soil. It does not need to look impressive to become real.',
  },
  {
    eyebrow: 'Stage 02 · Roots',
    title: 'Progress starts before it shows.',
    body: 'The first honest repetitions build roots beneath the surface and make returning a little easier.',
  },
  {
    eyebrow: 'Stage 03 · First growth',
    title: 'Let one action break through.',
    body: 'A small completed step turns intention into visible movement—something alive enough to continue.',
  },
  {
    eyebrow: 'Stage 04 · Young tree',
    title: 'Consistency becomes structure.',
    body: 'Each completed day adds a branch, strengthens the trunk, and makes the habit easier to return to.',
  },
  {
    eyebrow: 'Stage 05 · Bloom',
    title: 'Your rhythm begins to flower.',
    body: 'Steady effort creates energy, confidence, and signs of growth that you can finally feel.',
  },
  {
    eyebrow: 'Stage 06 · Harvest',
    title: 'A garden built from real days.',
    body: 'Small habits compound into a colourful living record—alive with fruit, motion, and room to keep growing.',
    cta: true,
    brand: true,
  },
];

export const STAGE_LABELS = ['Seed', 'Roots', 'Sprout', 'Tree', 'Bloom', 'Harvest'];
// The new three-film hero is edited into one 30-second scroll story. Each
// 10-second film carries two narrative beats so every chapter remains reachable.
export const SCENE_STARTS = [0, 5, 10, 15, 20, 25];
export const STORY_PLAYBACK_END = 29.96;
export const TOTAL_STORY_DURATION = STORY_PLAYBACK_END;
export const STAGE_TONES = [
  'rgba(32, 62, 32, .10)',
  'rgba(112, 72, 38, .11)',
  'rgba(48, 104, 58, .09)',
  'rgba(100, 126, 66, .08)',
  'rgba(142, 82, 86, .08)',
  'rgba(212, 154, 72, .10)',
];


export const systems = [
  {
    no: '01', tag: 'Daily ritual', title: 'Do the real thing',
    copy: 'Complete a meaningful action, not a cosmetic checkbox.',
    detail: 'Florivow accepts a real completion signal before anything in the garden changes.',
    metric: '1 honest action', Icon: Target, className: 'system-card system-card--forest',
    image: '/florivow-growth-seed-v2.webp', alt: 'A seed beginning to root in rich soil',
  },
  {
    no: '02', tag: 'Resource loop', title: 'Earn one drop',
    copy: 'Every completed action creates one deliberate watering choice.',
    detail: 'Rewards stay scarce and understandable: one verified action becomes one usable drop.',
    metric: `+${WATER_DROPS_PER_COMPLETION} water drop`, Icon: Droplets, className: 'system-card system-card--moss',
    image: '/florivow-growth-sprout-v2.webp', alt: 'A freshly watered sprout emerging at sunrise',
  },
  {
    no: '03', tag: 'Living garden', title: 'Choose what grows',
    copy: 'Spend water on the plant that matters most to you today.',
    detail: 'You decide where effort compounds, turning routine into a garden with personal meaning.',
    metric: 'Your choice matters', Icon: Sprout, className: 'system-card system-card--sage',
    image: '/florivow-growth-tree-v2.webp', alt: 'A young tree growing in a circular living garden',
  },
  {
    no: '04', tag: 'Proof over hype', title: 'Harvest the evidence',
    copy: 'Five honest waterings become something visible and worth keeping.',
    detail: 'The final reward is not a badge. It is a visible record of effort you can revisit.',
    metric: '5 drops → harvest', Icon: Trophy, className: 'system-card system-card--lime',
    image: '/florivow-growth-harvest-v2.webp', alt: 'Ripe apples growing on a mature garden tree',
  },
];

export const BELIEF_POINTS = [
  { no: '01', title: 'Honest inputs', copy: 'A completed action should mean something happened in real life.' },
  { no: '02', title: 'Deliberate rewards', copy: 'Progress becomes a choice, not an endless stream of confetti.' },
  { no: '03', title: 'Gentle continuity', copy: 'A missed day pauses the story. It never deletes what you built.' },
];

export const RETURN_WEEK = [
  { day: 'Mon', label: 'Done', state: 'done', detail: 'A focused action was completed and stored.' },
  { day: 'Tue', label: 'Done', state: 'done', detail: 'Another honest repetition strengthened the habit.' },
  { day: 'Wed', label: 'Paused', state: 'paused', detail: 'A pause was recorded. No progress was removed.' },
  { day: 'Thu', label: 'Done', state: 'done', detail: 'The routine resumed without a recovery penalty.' },
  { day: 'Fri', label: 'Return', state: 'today', detail: 'One honest action is enough to continue the story.' },
  { day: 'Sat', label: 'Open', state: 'open', detail: 'Open space is not failure. It is simply unwritten.' },
  { day: 'Sun', label: 'Open', state: 'open', detail: 'The garden waits quietly for the next real action.' },
];

export const PROCESS_STEPS = [
  { no: '01', title: 'Show up', copy: 'Complete one real habit, timed mission, or verified movement.', signal: 'Signal', outcome: 'Honest input', Icon: Target },
  { no: '02', title: 'Earn water', copy: 'Each honest action awards one drop you can spend with intention.', signal: 'Reward', outcome: `+${WATER_DROPS_PER_COMPLETION} water drop`, Icon: Droplets },
  { no: '03', title: 'Grow proof', copy: 'Water a plant, watch it mature, and harvest visible evidence of consistency.', signal: 'Outcome', outcome: 'Visible growth', Icon: Sprout },
];

export const features = [
  { Icon: Radar, title: 'GPS runs, not guesswork', copy: 'Run rewards require real movement, live location, distance, time, and accuracy checks.', tag: 'Verified movement', proof: 'Protected run missions only complete from a trustworthy GPS session.' },
  { Icon: BarChart3, title: 'Progress with receipts', copy: 'Your heatmap and journal move only when stored activity data says they should.', tag: 'Stored evidence', proof: 'Every visible change can be traced back to an actual completed activity.' },
  { Icon: ShieldCheck, title: 'Preview is not proof', copy: 'Demo sync and manual imports remain previews and cannot mint rewards.', tag: 'Anti-cheat boundary', proof: 'Exploration stays possible without letting mock data affect real progress.' },
  { Icon: Leaf, title: 'A calmer streak system', copy: 'Plants wait when life gets busy. Return without punishment and continue growing.', tag: 'Gentle continuity', proof: 'Pauses preserve your garden instead of weaponising guilt to pull you back.' },
];



export const MENU_ITEMS = [
  {
    label: 'Home', id: 'home', number: '01', eyebrow: 'The living opening',
    copy: 'Watch one small intention move from seed to a garden you can see.',
    image: '/florivow-hero-poster-v2.webp', alt: 'A luminous sprout growing in a cinematic garden at sunrise',
  },
  {
    label: 'Live demo', id: 'demo', number: '02', eyebrow: 'Try the product loop',
    copy: 'Complete a focus mission, earn one drop, and grow a seed before signing up.',
    image: '/florivow-growth-sprout-v2.webp', alt: 'A freshly watered sprout emerging at sunrise',
  },
  {
    label: 'System', id: 'system', number: '03', eyebrow: 'How growth stays honest',
    copy: 'Explore the four connected stages and the safeguards behind each reward.',
    image: '/florivow-growth-tree-v2.webp', alt: 'A young tree growing in a circular living garden',
  },
  {
    label: 'FAQ', id: 'faq', number: '04', eyebrow: 'Clear product boundaries',
    copy: 'Understand missed days, verified data, and where your progress is stored.',
    image: '/florivow-growth-seed-v2.webp', alt: 'A seed beginning to root in rich soil',
  },
];


export const LANDING_STATS = [
  { value: String(PROGRESS_HEATMAP_DAYS), label: 'Days shown in the current progress heatmap' },
  { value: String(GARDEN_PLOT_COUNT).padStart(2, '0'), label: 'Garden plots available in the current build' },
  { value: String(WATER_DROPS_PER_COMPLETION).padStart(2, '0'), label: 'Standard water reward per saved completion' },
  { value: PROTECTED_RUN_REQUIRES_GPS ? 'GPS' : 'OPT', label: 'Required only for protected run rewards' },
];

export const FAQ_ITEMS = [
  {
    q: 'What happens if I miss a day?',
    a: 'Nothing punitive. Your plants keep their progress, streaks stay calm, and you simply return with one honest action.',
  },
  {
    q: 'Can imported fitness data award rewards?',
    a: 'No. Manual JSON and demo syncs are preview-only. Only backend-verified provider data or Florivow’s own GPS tracker can complete protected missions.',
  },
  {
    q: 'Is my garden saved if I switch devices?',
    a: 'With the included Florivow API enabled, your account and garden sync across devices through revision-protected updates. A scoped browser cache keeps the app responsive offline, and Profile still provides portable JSON backups.',
  },
  {
    q: 'How do plants actually grow?',
    a: `Complete activities to earn water drops. Spend the number of drops that plant needs to mature it, then click ripe fruit, flowers, herbs, crops, or rare materials to collect them into inventory.`,
  },
];

const pointerFrames = new WeakMap();
const pointerPositions = new WeakMap();

export function setInteractivePointer(event) {
  if (event.pointerType === 'touch') return;
  const target = event.currentTarget;
  if (!(target instanceof Element)) return;

  pointerPositions.set(target, { clientX: event.clientX, clientY: event.clientY });
  if (pointerFrames.has(target)) return;

  const frame = window.requestAnimationFrame(() => {
    pointerFrames.delete(target);
    const position = pointerPositions.get(target);
    if (!position || !target.isConnected) return;
    const rect = target.getBoundingClientRect();
    const clampPointer = value => Math.min(Math.max(value, 0), 100);
    const x = clampPointer(((position.clientX - rect.left) / Math.max(rect.width, 1)) * 100);
    const y = clampPointer(((position.clientY - rect.top) / Math.max(rect.height, 1)) * 100);
    target.style.setProperty('--pointer-x', `${x}%`);
    target.style.setProperty('--pointer-y', `${y}%`);
  });
  pointerFrames.set(target, frame);
}

export function activateInteractiveSurface(event) {
  setInteractivePointer(event);
}

export function releaseInteractiveSurface(event) {
  const target = event.currentTarget;
  if (!(target instanceof Element)) return;
  const frame = pointerFrames.get(target);
  if (frame) window.cancelAnimationFrame(frame);
  pointerFrames.delete(target);
  pointerPositions.delete(target);
  target.style.setProperty('--pointer-x', '50%');
  target.style.setProperty('--pointer-y', '50%');
}
