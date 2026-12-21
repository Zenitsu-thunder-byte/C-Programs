const MAX_WORKOUTS = 25;
const WORKOUT_TYPES = new Map([
  ['run', 'Run'],
  ['walk', 'Walk'],
  ['hike', 'Hike'],
  ['ride', 'Ride'],
  ['cycling', 'Ride'],
  ['strength', 'Strength'],
  ['workout', 'Workout'],
  ['yoga', 'Yoga'],
  ['other', 'Other'],
]);

const isPlainObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

function boundedNumber(value, field, { min = 0, max, integer = false, optional = false } = {}) {
  if ((value === undefined || value === null || value === '') && optional) return 0;
  const number = Number(value);
  if (!Number.isFinite(number)) throw new Error(`${field} must be a finite number.`);
  if (number < min || (max !== undefined && number > max)) {
    throw new Error(`${field} must be between ${min} and ${max}.`);
  }
  if (integer && !Number.isInteger(number)) throw new Error(`${field} must be a whole number.`);
  return number;
}

function boundedText(value, field, { min = 1, max = 100, pattern } = {}) {
  if (typeof value !== 'string') throw new Error(`${field} must be text.`);
  const text = value.trim();
  if (text.length < min || text.length > max) throw new Error(`${field} must contain ${min}-${max} characters.`);
  if (pattern && !pattern.test(text)) throw new Error(`${field} has an invalid format.`);
  return text;
}

function normalizeWorkout(rawWorkout, index, summaryDate, seenIds) {
  const prefix = `workouts[${index}]`;
  if (!isPlainObject(rawWorkout)) throw new Error(`${prefix} must be an object.`);

  const originalId = boundedText(rawWorkout.id, `${prefix}.id`, {
    min: 3,
    max: 80,
    pattern: /^[A-Za-z0-9_-]+$/,
  });
  if (seenIds.has(originalId)) throw new Error(`${prefix}.id duplicates another workout.`);
  seenIds.add(originalId);

  const rawType = boundedText(rawWorkout.type, `${prefix}.type`, { min: 2, max: 24 }).toLowerCase();
  const type = WORKOUT_TYPES.get(rawType);
  if (!type) throw new Error(`${prefix}.type is not supported.`);

  const title = boundedText(rawWorkout.title, `${prefix}.title`, { min: 2, max: 100 });
  const duration = boundedNumber(rawWorkout.duration ?? rawWorkout.durationMinutes, `${prefix}.duration`, {
    min: 1,
    max: 600,
    integer: true,
  });
  const distanceKm = boundedNumber(rawWorkout.distanceKm ?? 0, `${prefix}.distanceKm`, {
    min: 0,
    max: 200,
  });
  const workoutDate = boundedText(rawWorkout.date, `${prefix}.date`, {
    min: 10,
    max: 10,
    pattern: /^\d{4}-\d{2}-\d{2}$/,
  });
  if (workoutDate !== summaryDate) throw new Error(`${prefix}.date must match the summary date.`);

  const source = boundedText(rawWorkout.source, `${prefix}.source`, { min: 2, max: 40 });
  const time = rawWorkout.time === undefined
    ? 'Imported'
    : boundedText(rawWorkout.time, `${prefix}.time`, { min: 2, max: 24 });

  const maxSpeedByType = { Run: 30, Walk: 12, Hike: 12, Ride: 70 };
  const maxSpeed = maxSpeedByType[type];
  if (maxSpeed && distanceKm > (duration / 60) * maxSpeed + 0.25) {
    throw new Error(`${prefix} has an implausible distance for its duration and type.`);
  }
  if (['Strength', 'Workout', 'Yoga'].includes(type) && distanceKm > 1) {
    throw new Error(`${prefix}.distanceKm is too high for a ${type.toLowerCase()} session.`);
  }

  return {
    id: `import-${summaryDate}-${originalId}`,
    type,
    title,
    duration,
    distanceKm: Number(distanceKm.toFixed(2)),
    source: `Imported JSON · ${source}`,
    time,
    date: workoutDate,
    verified: false,
    rewardEligible: false,
  };
}

export function validateFitnessImport(raw, today) {
  if (!isPlainObject(raw)) throw new Error('The JSON root must be an object.');

  const date = boundedText(raw.date, 'date', {
    min: 10,
    max: 10,
    pattern: /^\d{4}-\d{2}-\d{2}$/,
  });
  if (date !== today) throw new Error(`Only data for today (${today}) can be imported.`);

  const steps = boundedNumber(raw.steps, 'steps', { min: 0, max: 100000, integer: true });
  const distanceKm = boundedNumber(raw.distanceKm, 'distanceKm', { min: 0, max: 200 });
  const activeMinutes = boundedNumber(raw.activeMinutes, 'activeMinutes', { min: 0, max: 1440, integer: true });
  const calories = boundedNumber(raw.calories, 'calories', { min: 0, max: 12000, integer: true });
  const restingHeartRate = boundedNumber(raw.restingHeartRate, 'restingHeartRate', {
    min: 0,
    max: 220,
    integer: true,
    optional: true,
  });
  if (restingHeartRate > 0 && restingHeartRate < 30) {
    throw new Error('restingHeartRate must be 0 or between 30 and 220 bpm.');
  }

  if (!Array.isArray(raw.workouts)) throw new Error('workouts must be an array.');
  if (raw.workouts.length > MAX_WORKOUTS) throw new Error(`workouts may contain at most ${MAX_WORKOUTS} entries.`);

  const seenIds = new Set();
  const workouts = raw.workouts.map((workout, index) => normalizeWorkout(workout, index, date, seenIds));
  const listedDistance = workouts.reduce((sum, workout) => sum + workout.distanceKm, 0);
  const longestWorkout = workouts.reduce((max, workout) => Math.max(max, workout.duration), 0);

  if (listedDistance > distanceKm + 0.5) {
    throw new Error('The workout distances exceed the daily distance summary.');
  }
  if (longestWorkout > activeMinutes + 5) {
    throw new Error('A workout duration exceeds the daily active-minutes summary.');
  }
  if (steps > 0 && distanceKm > 0 && steps / distanceKm > 4000) {
    throw new Error('The steps-to-distance ratio is implausibly high.');
  }

  return {
    date,
    steps,
    distanceKm: Number(distanceKm.toFixed(2)),
    activeMinutes,
    calories,
    restingHeartRate,
    workouts,
    lastSyncedAt: new Date().toISOString(),
    verification: 'unverified-import',
    dataTrust: 'preview-only',
    rewardEligible: false,
  };
}

export const FITNESS_IMPORT_MAX_BYTES = 256 * 1024;
