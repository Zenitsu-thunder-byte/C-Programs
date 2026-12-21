import test from 'node:test';
import assert from 'node:assert/strict';
import { validateFitnessImport } from '../src/fitnessValidation.js';

const TODAY = '2026-08-02';

function validPayload() {
  return {
    date: TODAY,
    steps: 8200,
    distanceKm: 6.2,
    activeMinutes: 55,
    calories: 430,
    restingHeartRate: 64,
    workouts: [{
      id: 'morning-run',
      type: 'run',
      title: 'Morning run',
      duration: 30,
      distanceKm: 4.8,
      date: TODAY,
      source: 'Phone tracker',
      time: '07:15',
    }],
  };
}

test('valid imported fitness data is normalized but never grants rewards', () => {
  const result = validateFitnessImport(validPayload(), TODAY);
  assert.equal(result.distanceKm, 6.2);
  assert.equal(result.verification, 'unverified-import');
  assert.equal(result.rewardEligible, false);
  assert.equal(result.workouts[0].id, `import-${TODAY}-morning-run`);
  assert.equal(result.workouts[0].verified, false);
  assert.match(result.workouts[0].source, /^Imported JSON/);
});

test('imports are limited to the current date', () => {
  const payload = validPayload();
  payload.date = '2026-08-01';
  payload.workouts[0].date = '2026-08-01';
  assert.throws(() => validateFitnessImport(payload, TODAY), /Only data for today/);
});

test('implausible workout speed is rejected', () => {
  const payload = validPayload();
  payload.distanceKm = 30;
  payload.workouts[0].distanceKm = 25;
  payload.workouts[0].duration = 20;
  assert.throws(() => validateFitnessImport(payload, TODAY), /implausible distance/);
});

test('duplicate workout IDs and inconsistent summaries are rejected', () => {
  const duplicate = validPayload();
  duplicate.workouts.push({ ...duplicate.workouts[0] });
  assert.throws(() => validateFitnessImport(duplicate, TODAY), /duplicates another workout/);

  const excessiveDistance = validPayload();
  excessiveDistance.distanceKm = 2;
  assert.throws(() => validateFitnessImport(excessiveDistance, TODAY), /exceed the daily distance summary/);
});
