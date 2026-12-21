import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('Phase 67 uses a shorter two-step onboarding flow', async () => {
  const onboarding = await read('src/components/Onboarding.jsx');

  assert.match(onboarding, /const MIN_HABITS = 1;/);
  assert.match(onboarding, /useState\(\['mind'\]\)/);
  assert.match(onboarding, /Step \{step\} of 2/);
  assert.match(onboarding, /aria-valuemax="2"/);
  assert.match(onboarding, /What would you like to improve\?/);
  assert.match(onboarding, /onClick=\{\(\) => onComplete\(selected\)\}/);
  assert.match(onboarding, /Start my garden/);
  assert.doesNotMatch(onboarding, /setStep\(3\)/);
});

test('onboarding copy is supportive and permits a small start', async () => {
  const onboarding = await read('src/components/Onboarding.jsx');

  assert.match(onboarding, /Start gently\. One meaningful routine is enough to begin/);
  assert.match(onboarding, /A smaller plan is often easier to keep/);
  assert.match(onboarding, /add, pause, or change routines/);
  assert.doesNotMatch(onboarding, /fake streaks|borrowed rewards|earned honestly|clean history/i);
});

test('prominent dashboard copy focuses on progress rather than proof', async () => {
  const [today, habits] = await Promise.all([
    read('src/components/TodayDashboard.jsx'),
    read('src/components/HabitsPage.jsx'),
  ]);

  assert.match(today, /Your next step/);
  assert.doesNotMatch(today, /Next honest action/);
  assert.match(habits, /Progress saved\. Your garden earned water\./);
  assert.match(habits, /Progress saved for today/);
});
