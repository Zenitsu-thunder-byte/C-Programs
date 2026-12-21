import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const sections = fs.readFileSync(new URL('../src/components/landing/LandingSections.jsx', import.meta.url), 'utf8');
const effects = fs.readFileSync(new URL('../src/styles/landing-scroll-effects.css', import.meta.url), 'utf8');
const performanceEffects = fs.readFileSync(new URL('../src/styles/landing-phase45-2-scroll-performance.css', import.meta.url), 'utf8');
const hook = fs.readFileSync(new URL('../src/hooks/useLandingExperience.js', import.meta.url), 'utf8');
const chapters = fs.readFileSync(new URL('../src/motion/landingScrollChapters.js', import.meta.url), 'utf8');

test('FAQ expansion is controlled by the accordion state, not pointer hover state', () => {
  assert.doesNotMatch(sections, /hoverFaq|setHoverFaq/);
  assert.match(sections, /const isOpen = openFaq === index/);
});

test('landing shows the product loop before the supporting chapters', () => {
  const demo = sections.indexOf('id="demo"');
  const imperfectWeek = sections.indexOf('id="about"');
  const system = sections.indexOf('id="system"');
  assert.ok(demo >= 0 && imperfectWeek > demo && system > imperfectWeek);
  assert.match(sections, /Complete focus session/);
  assert.match(sections, /Water the wild seed/);
  assert.match(sections, /stage-\$\{demoStep\}/);
});

test('interactive preview uses the modern focus and living-garden composition', () => {
  assert.match(sections, /lumora-preview-focus-card/);
  assert.match(sections, /lumora-preview-growth-meter/);
  assert.match(sections, /lumora-preview-garden-media/);
  assert.match(sections, /lumora-preview-garden-image--sprout/);
  assert.doesNotMatch(sections, /lumora-app-preview-top|lumora-preview-sidebar/);
});

test('the system and feature proof are presented in one combined chapter', () => {
  assert.match(sections, /lumora-system-proof/);
  assert.match(sections, /systems\.slice\(0, 3\)/);
  assert.match(sections, /const guard = features\[index\]/);
  assert.doesNotMatch(sections, /lumora-feature-rows/);
  assert.doesNotMatch(sections, /lumora-stats-wrap/);
});

test('FAQ row motion avoids blur and permanent will-change', () => {
  assert.doesNotMatch(effects, /--faq-row-blur/);
  assert.match(effects, /\.is-scroll-entering \{ will-change: transform, opacity; \}/);
  assert.match(effects, /@media \(hover: hover\) and \(pointer: fine\)/);
});

test('landing motion pauses with page visibility and uses gated chapter updates', () => {
  assert.match(hook, /visibilitychange/);
  assert.match(hook, /createLandingScrollChapters/);
  assert.doesNotMatch(hook, /updateScenes\(\)/);
  assert.match(chapters, /IntersectionObserver/);
  assert.match(chapters, /dataset\.faqScrollEntered/);
});


test('landing blur pass avoids full-card filters and has a transform-only fallback', () => {
  assert.match(performanceEffects, /\[data-card-reveal\][\s\S]*?filter: none/);
  assert.match(performanceEffects, /lumora-scroll-card-in-lite/);
  assert.match(performanceEffects, /@media \(max-width: 900px\), \(hover: none\), \(update: slow\)/);
  assert.match(performanceEffects, /lumora-is-scrolling/);
  assert.match(hook, /classList\.add\('lumora-is-scrolling'\)/);
  assert.match(hook, /140/);
});
