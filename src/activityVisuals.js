import runningImage from './assets/habits/running.webp';
import walkingImage from './assets/habits/walking.webp';
import strengthImage from './assets/habits/strength.webp';
import stretchingImage from './assets/habits/stretching.webp';
import codingImage from './assets/habits/coding.webp';
import readingImage from './assets/habits/reading.webp';
import meditationImage from './assets/habits/meditation.webp';
import journalingImage from './assets/habits/journaling.webp';
import hydrationImage from './assets/habits/hydration.webp';
import sleepImage from './assets/habits/sleep.webp';

export const ACTIVITY_VISUALS = Object.freeze({
  running: runningImage,
  walking: walkingImage,
  strength: strengthImage,
  stretching: stretchingImage,
  coding: codingImage,
  reading: readingImage,
  meditation: meditationImage,
  journaling: journalingImage,
  hydration: hydrationImage,
  sleep: sleepImage,
});

const ACTIVITY_KIND_BY_ID = Object.freeze({
  mind: 'meditation',
  body: 'running',
  learn: 'reading',
  rest: 'sleep',
  'run-30': 'running',
  'walk-20': 'walking',
  'strength-25': 'strength',
  'stretch-10': 'stretching',
  'code-30': 'coding',
  'read-20': 'reading',
  'meditate-10': 'meditation',
  'journal-10': 'journaling',
  'water-8': 'hydration',
  'sleep-plan': 'sleep',
});

const LEGACY_BOTANICAL_IMAGE = /(?:garden[\\/]|lotus|sunflower|basil|lavender|mint|rose|aloe|bamboo|strawberry|tomato|carrot|pumpkin|blueberry|grape|orange|corn|apple|moonflower|cactus|mushroom|blossom|golden-lotus)[^/]*\.(?:avif|gif|jpe?g|png|webp)(?:$|[?#])/i;
const USER_IMAGE = /^(?:data:image\/|blob:|https?:\/\/)/i;

export function isUserActivityImage(image) {
  return typeof image === 'string' && USER_IMAGE.test(image.trim());
}

export function inferActivityKind(activity = {}) {
  const stableKind = ACTIVITY_KIND_BY_ID[String(activity.id || '').trim()];
  if (stableKind) return stableKind;

  const copy = `${activity.title || ''} ${activity.description || ''} ${activity.note || ''} ${activity.category || ''}`.toLowerCase();
  if (/\b(run|running|jog|jogging)\b/.test(copy)) return 'running';
  if (/\b(walk|walking|steps?|outdoor)\b/.test(copy)) return 'walking';
  if (/\b(strength|workout|gym|push[- ]?ups?|squats?|weights?|dumbbells?)\b/.test(copy)) return 'strength';
  if (/\b(stretch|stretching|mobility|yoga|flexibility)\b/.test(copy)) return 'stretching';
  if (/\b(code|coding|programming|developer|develop|software)\b/.test(copy)) return 'coding';
  if (/\b(read|reading|book|books|learn|learning|study|studying)\b/.test(copy)) return 'reading';
  if (/\b(journal|journaling|write|writing|reflection|reflect)\b/.test(copy)) return 'journaling';
  if (/\b(water|hydration|hydrate|drink|glasses)\b/.test(copy)) return 'hydration';
  if (/\b(sleep|bed|bedtime|rest|night|recovery|sunset|wind down)\b/.test(copy)) return 'sleep';
  if (/\b(meditation|meditate|breathing|breath|mindful|mindfulness|calm)\b/.test(copy)) return 'meditation';

  const category = String(activity.category || '').toLowerCase();
  if (category.includes('fitness')) return 'strength';
  if (category.includes('learning')) return 'reading';
  if (category.includes('recovery')) return 'sleep';
  if (category.includes('wellness')) return 'hydration';
  if (category.includes('mind')) return 'meditation';
  return 'journaling';
}

export function getActivityImage(activity = {}) {
  const explicitImage = typeof activity.image === 'string' ? activity.image.trim() : '';

  // User uploads and remote image choices are intentional and always win.
  if (isUserActivityImage(explicitImage)) return explicitImage;

  const kind = inferActivityKind(activity);
  const canonicalImage = ACTIVITY_VISUALS[kind];
  if (canonicalImage) return canonicalImage;

  // Preserve unknown bundled artwork only when it is not an old plant image.
  if (explicitImage && !LEGACY_BOTANICAL_IMAGE.test(explicitImage)) return explicitImage;
  return ACTIVITY_VISUALS.journaling;
}

/**
 * Repairs old saved demo/account data once while preserving custom user images.
 * The original array is returned when every image is already canonical so this
 * helper is safe to call from React state migrations without causing loops.
 */
export function migrateActivityImages(items) {
  if (!Array.isArray(items)) return items;
  let changed = false;
  const migrated = items.map(item => {
    if (!item || typeof item !== 'object') return item;
    const image = getActivityImage(item);
    if (!image || image === item.image) return item;
    changed = true;
    return { ...item, image };
  });
  return changed ? migrated : items;
}
