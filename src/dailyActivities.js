import { ACTIVITY_VISUALS } from './activityVisuals.js';

export { getActivityImage, migrateActivityImages } from './activityVisuals.js';

export const ACTIVITY_IMAGES = Object.freeze({
  mind: ACTIVITY_VISUALS.meditation,
  body: ACTIVITY_VISUALS.running,
  learn: ACTIVITY_VISUALS.reading,
  rest: ACTIVITY_VISUALS.sleep,
  'run-30': ACTIVITY_VISUALS.running,
  'walk-20': ACTIVITY_VISUALS.walking,
  'strength-25': ACTIVITY_VISUALS.strength,
  'stretch-10': ACTIVITY_VISUALS.stretching,
  'code-30': ACTIVITY_VISUALS.coding,
  'read-20': ACTIVITY_VISUALS.reading,
  'meditate-10': ACTIVITY_VISUALS.meditation,
  'journal-10': ACTIVITY_VISUALS.journaling,
  'water-8': ACTIVITY_VISUALS.hydration,
  'sleep-plan': ACTIVITY_VISUALS.sleep,
});

export const DEFAULT_DAILY_ACTIVITIES = [
  { id: 'run-30', title: '30-minute run', category: 'Fitness', duration: 30, emoji: '🏃', image: ACTIVITY_VISUALS.running, reward: 18, note: 'Easy pace or intervals', verificationType: 'gps' },
  { id: 'walk-20', title: 'Outdoor walk', category: 'Fitness', duration: 20, emoji: '🚶', image: ACTIVITY_VISUALS.walking, reward: 12, note: 'Fresh air and steady steps', verificationType: 'timer' },
  { id: 'strength-25', title: 'Strength workout', category: 'Fitness', duration: 25, emoji: '💪', image: ACTIVITY_VISUALS.strength, reward: 16, note: 'Push, pull, legs or full body', verificationType: 'timer' },
  { id: 'stretch-10', title: 'Mobility & stretching', category: 'Recovery', duration: 10, emoji: '🧘', image: ACTIVITY_VISUALS.stretching, reward: 8, note: 'Loosen the body gently', verificationType: 'timer' },
  { id: 'code-30', title: 'Coding practice', category: 'Learning', duration: 30, emoji: '💻', image: ACTIVITY_VISUALS.coding, reward: 18, note: 'Solve one focused problem', verificationType: 'timer' },
  { id: 'read-20', title: 'Read 20 pages', category: 'Learning', duration: 25, emoji: '📚', image: ACTIVITY_VISUALS.reading, reward: 14, note: 'Book, notes or documentation', verificationType: 'timer' },
  { id: 'meditate-10', title: 'Mindful breathing', category: 'Mindfulness', duration: 10, emoji: '🪷', image: ACTIVITY_VISUALS.meditation, reward: 10, note: 'Slow breathing, no phone', verificationType: 'timer' },
  { id: 'journal-10', title: 'Journal reflection', category: 'Mindfulness', duration: 10, emoji: '✍️', image: ACTIVITY_VISUALS.journaling, reward: 10, note: 'Write three honest lines', verificationType: 'timer' },
  { id: 'water-8', title: 'Drink 8 glasses', category: 'Wellness', duration: 0, emoji: '💧', image: ACTIVITY_VISUALS.hydration, reward: 10, note: 'Hydrate through the day', verificationType: 'counter', targetCount: 8 },
  { id: 'sleep-plan', title: 'Prepare for good sleep', category: 'Recovery', duration: 15, emoji: '🌙', image: ACTIVITY_VISUALS.sleep, reward: 12, note: 'Screens off and wind down', verificationType: 'timer' },
];

