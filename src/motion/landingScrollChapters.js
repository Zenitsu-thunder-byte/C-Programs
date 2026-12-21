const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));

function setProperty(element, name, value) {
  if (element) element.style.setProperty(name, value);
}

function clearProperties(element, properties) {
  if (!element) return;
  properties.forEach(property => element.style.removeProperty(property));
}

function isNearViewport(element, margin = 0.35) {
  if (!element) return false;
  const rect = element.getBoundingClientRect();
  const viewport = window.innerHeight;
  return rect.bottom >= -viewport * margin && rect.top <= viewport * (1 + margin);
}

function createDebugPanel() {
  const enabled = new URLSearchParams(window.location.search).get('motionDebug') === '1';
  if (!enabled) return { update() {}, destroy() {} };

  document.documentElement.classList.add('lumora-motion-debug');
  const panel = document.createElement('output');
  panel.setAttribute('aria-hidden', 'true');
  Object.assign(panel.style, {
    position: 'fixed',
    zIndex: '9999',
    right: '12px',
    bottom: '12px',
    maxWidth: 'min(330px, calc(100vw - 24px))',
    padding: '10px 12px',
    border: '1px solid rgba(216,239,152,.35)',
    borderRadius: '10px',
    color: '#eaf5d5',
    background: 'rgba(13,28,19,.9)',
    boxShadow: '0 12px 30px rgba(0,0,0,.2)',
    font: '600 11px/1.45 ui-monospace, SFMono-Regular, Menlo, monospace',
    pointerEvents: 'none',
    whiteSpace: 'pre-wrap',
  });
  document.body.appendChild(panel);

  return {
    update(lines) { panel.textContent = lines.join('\n'); },
    destroy() {
      panel.remove();
      document.documentElement.classList.remove('lumora-motion-debug');
    },
  };
}

function createViewportGate(elements, onChange) {
  const uniqueElements = [...new Set(elements.filter(Boolean))];
  const active = new Set(uniqueElements.filter(element => isNearViewport(element)));
  active.forEach(element => element.classList.add('is-motion-active'));

  if (!('IntersectionObserver' in window)) {
    uniqueElements.forEach(element => active.add(element));
    return {
      has: element => active.has(element),
      destroy() { uniqueElements.forEach(element => element.classList.remove('is-motion-active')); },
    };
  }

  const observer = new IntersectionObserver(entries => {
    let changed = false;
    entries.forEach(entry => {
      const shouldActivate = entry.isIntersecting;
      if (shouldActivate && !active.has(entry.target)) {
        active.add(entry.target);
        entry.target.classList.add('is-motion-active');
        changed = true;
      } else if (!shouldActivate && active.delete(entry.target)) {
        entry.target.classList.remove('is-motion-active');
        changed = true;
      }
    });
    if (changed) onChange();
  }, { rootMargin: '35% 0px 35% 0px', threshold: 0 });

  uniqueElements.forEach(element => observer.observe(element));

  return {
    has: element => active.has(element),
    destroy() {
      observer.disconnect();
      uniqueElements.forEach(element => element.classList.remove('is-motion-active'));
      active.clear();
    },
  };
}

export function createLandingScrollChapters({ requestFrame }) {
  const driftElements = [...document.querySelectorAll('.lumora-landing [data-scroll-drift]')];
  const driftSection = driftElements[0]?.closest('.lumora-scroll-words') || null;
  const faqScene = document.querySelector('.lumora-landing [data-faq-scene]');
  const faqItems = [...document.querySelectorAll('.lumora-landing [data-faq-scroll-item]')];
  const faqHeading = document.querySelector('.lumora-landing [data-faq-heading]');
  const faqOrbit = faqScene?.querySelector('.lumora-faq-orbit') || null;
  const finaleScenes = [...document.querySelectorAll('.lumora-landing [data-finale-scene]')];
  const finaleHeadings = [...document.querySelectorAll('.lumora-landing [data-finale-heading]')];
  const finaleStats = [...document.querySelectorAll('.lumora-landing [data-finale-stat]')];
  const statsEcho = document.querySelector('.lumora-landing .lumora-stats-echo');
  const finaleWatermark = document.querySelector('.lumora-landing [data-finale-watermark]');
  const debug = createDebugPanel();
  const gate = createViewportGate([driftSection, faqScene, ...finaleScenes], requestFrame);

  let viewportWidth = window.innerWidth;
  let viewportHeight = window.innerHeight;

  const updateDrift = debugValues => {
    if (!driftSection || !driftElements.length || !gate.has(driftSection)) return;
    const rect = driftSection.getBoundingClientRect();
    const total = viewportHeight + rect.height;
    const progress = clamp((viewportHeight - rect.top) / Math.max(total, 1));
    const focus = clamp(1 - Math.abs(progress - 0.5) * 2);

    setProperty(driftSection, '--scroll-word-progress', progress.toFixed(4));
    setProperty(driftSection, '--scroll-word-focus', focus.toFixed(4));
    setProperty(driftSection, '--scroll-word-alpha', (0.2 + focus * 0.22).toFixed(3));
    setProperty(driftSection, '--scroll-word-light-x', `${(18 + progress * 64).toFixed(2)}%`);
    setProperty(driftSection, '--scroll-word-ring-y', `${((0.5 - progress) * 90).toFixed(2)}px`);
    setProperty(driftSection, '--scroll-word-ring-scale', (0.88 + focus * 0.2).toFixed(4));

    driftElements.forEach(element => {
      const from = Number(element.dataset.xFrom || 0);
      const to = Number(element.dataset.xTo || 0);
      const x = from + (to - from) * progress;
      const secondRow = element.parentElement?.matches('.lumora-scroll-word-row:nth-child(2)');
      const y = (secondRow ? progress - 0.5 : 0.5 - progress) * (secondRow ? 46 : 42);
      const rotation = (secondRow ? progress - 0.5 : 0.5 - progress) * (secondRow ? 2.3 : 2.6);
      setProperty(element, '--scroll-drift-x', `${x}%`);
      setProperty(element, '--scroll-drift-y', `${y.toFixed(2)}px`);
      setProperty(element, '--scroll-drift-rotate', `${rotation.toFixed(3)}deg`);
    });

    debugValues.push(`words ${progress.toFixed(3)}`);
  };

  const settleFaqItem = item => {
    if (item.dataset.faqScrollEntered !== 'true') item.dataset.faqScrollEntered = 'true';
    item.classList.remove('is-scroll-entering');
    item.classList.add('is-scroll-settled');
    setProperty(item, '--faq-row-x', '0px');
    setProperty(item, '--faq-row-y', '0px');
    setProperty(item, '--faq-row-scale', '1');
    setProperty(item, '--faq-row-opacity', '1');
    setProperty(item, '--faq-line-progress', '100%');
  };

  const updateFaq = debugValues => {
    if (!faqScene || !gate.has(faqScene)) return;
    const sceneRect = faqScene.getBoundingClientRect();
    const total = viewportHeight + sceneRect.height;
    const progress = clamp((viewportHeight - sceneRect.top) / Math.max(total, 1));
    const focus = clamp(1 - Math.abs(progress - 0.5) * 2);
    const compact = viewportWidth < 768;

    setProperty(faqScene, '--faq-scene-progress', progress.toFixed(4));
    setProperty(faqScene, '--faq-scene-focus', focus.toFixed(4));
    setProperty(faqScene, '--faq-glow-x', `${(14 + progress * 72).toFixed(2)}%`);
    setProperty(faqScene, '--faq-orbit-rotate', `${(-18 + progress * 52).toFixed(2)}deg`);
    setProperty(faqScene, '--faq-orbit-y', `${((0.5 - progress) * (compact ? 45 : 110)).toFixed(2)}px`);

    if (faqHeading) {
      const headingRect = faqHeading.getBoundingClientRect();
      const headingEnter = clamp((viewportHeight * 0.93 - headingRect.top) / Math.max(viewportHeight * 0.68, 1));
      const headingFocus = clamp(1 - Math.abs(headingRect.top + headingRect.height * 0.5 - viewportHeight * 0.48) / Math.max(viewportHeight * 0.74, 1));
      setProperty(faqHeading, '--faq-heading-enter', headingEnter.toFixed(4));
      setProperty(faqHeading, '--faq-heading-focus', headingFocus.toFixed(4));
      setProperty(faqHeading, '--faq-title-x-a', `${((1 - headingEnter) * (compact ? -28 : -92) + (0.5 - progress) * 12).toFixed(2)}px`);
      setProperty(faqHeading, '--faq-title-x-b', `${((1 - headingEnter) * (compact ? 32 : 118) + (progress - 0.5) * 16).toFixed(2)}px`);
      setProperty(faqHeading, '--faq-copy-y', `${((1 - headingEnter) * 54 + (0.5 - headingFocus) * 9).toFixed(2)}px`);
    }

    // Read every row rect once, then only write styles after the read batch.
    const itemRects = faqItems.map(item => item.getBoundingClientRect());
    faqItems.forEach((item, index) => {
      const alreadyEntered = item.dataset.faqScrollEntered === 'true';
      const isOpen = item.classList.contains('is-open');
      if (alreadyEntered || isOpen) {
        if (!item.classList.contains('is-scroll-settled')) settleFaqItem(item);
        return;
      }

      const itemRect = itemRects[index];
      const enter = clamp((viewportHeight * 0.94 - itemRect.top) / Math.max(viewportHeight * 0.46, 1));
      if (enter >= 0.985) {
        settleFaqItem(item);
        return;
      }

      const direction = index % 2 === 0 ? -1 : 1;
      const distance = compact ? 28 : 68;
      const x = (1 - enter) * direction * distance;
      const y = (1 - enter) * (compact ? 38 : 58);
      const scale = 0.96 + enter * 0.04;
      const opacity = 0.12 + enter * 0.88;
      const line = clamp(enter * 1.12) * 100;

      item.classList.add('is-scroll-entering');
      item.classList.remove('is-scroll-settled');
      setProperty(item, '--faq-row-x', `${x.toFixed(2)}px`);
      setProperty(item, '--faq-row-y', `${y.toFixed(2)}px`);
      setProperty(item, '--faq-row-scale', scale.toFixed(4));
      setProperty(item, '--faq-row-opacity', opacity.toFixed(4));
      setProperty(item, '--faq-line-progress', `${line.toFixed(2)}%`);
      });

    if (faqOrbit) setProperty(faqOrbit, '--faq-orbit-opacity', (0.08 + focus * 0.14).toFixed(4));
    debugValues.push(`faq ${progress.toFixed(3)}`);
  };

  const settleStat = item => {
    item.dataset.finaleEntered = 'true';
    item.classList.remove('is-scroll-entering');
    item.classList.add('is-scroll-settled');
    setProperty(item, '--stat-x', '0px');
    setProperty(item, '--stat-y', '0px');
    setProperty(item, '--stat-scale', '1');
    setProperty(item, '--stat-opacity', '1');
    setProperty(item, '--stat-number-y', '0px');
  };

  const updateFinale = debugValues => {
    const activeScenes = finaleScenes.filter(scene => gate.has(scene));
    if (!activeScenes.length) return;

    finaleHeadings.forEach((heading, index) => {
      const scene = heading.closest('[data-finale-scene]');
      if (!scene || !gate.has(scene)) return;
      const rect = heading.getBoundingClientRect();
      const enter = clamp((viewportHeight * 0.94 - rect.top) / Math.max(viewportHeight * 0.7, 1));
      const centerDistance = Math.abs(rect.top + rect.height * 0.5 - viewportHeight * 0.5);
      const focus = clamp(1 - centerDistance / Math.max(viewportHeight * 0.78, 1));
      const compact = viewportWidth < 768;
      setProperty(heading, '--finale-enter', enter.toFixed(4));
      setProperty(heading, '--finale-focus', focus.toFixed(4));
      setProperty(heading, '--finale-title-x-a', `${((1 - enter) * (compact ? -26 : -105) + (0.5 - focus) * -8).toFixed(2)}px`);
      setProperty(heading, '--finale-title-x-b', `${((1 - enter) * (compact ? 30 : 126) + (0.5 - focus) * 10).toFixed(2)}px`);
      setProperty(heading, '--finale-copy-y', `${((1 - enter) * 68 + (0.5 - focus) * 12).toFixed(2)}px`);
      heading.dataset.finaleHeadingIndex = String(index);
    });

    const statRects = finaleStats.map(item => item.getBoundingClientRect());
    finaleStats.forEach((item, index) => {
      const scene = item.closest('[data-finale-scene]');
      if (!scene || !gate.has(scene)) return;
      if (item.dataset.finaleEntered === 'true') return;
      const rect = statRects[index];
      const enter = clamp((viewportHeight * 0.96 - rect.top) / Math.max(viewportHeight * 0.5, 1));
      if (enter >= 0.985) {
        settleStat(item);
        return;
      }
      const direction = index % 2 === 0 ? -1 : 1;
      item.classList.add('is-scroll-entering');
      setProperty(item, '--stat-x', `${((1 - enter) * direction * 42).toFixed(2)}px`);
      setProperty(item, '--stat-y', `${((1 - enter) * 72).toFixed(2)}px`);
      setProperty(item, '--stat-scale', `${(0.94 + enter * 0.06).toFixed(4)}`);
      setProperty(item, '--stat-opacity', `${(0.1 + enter * 0.9).toFixed(4)}`);
      setProperty(item, '--stat-number-y', `${((1 - enter) * 5).toFixed(2)}px`);
      });

    if (statsEcho) {
      const section = statsEcho.closest('[data-finale-scene]');
      if (section && gate.has(section)) {
        const rect = section.getBoundingClientRect();
        const progress = clamp((viewportHeight - rect.top) / Math.max(viewportHeight + rect.height, 1));
        setProperty(statsEcho, '--stats-echo-x', `${(-16 + progress * 32).toFixed(3)}%`);
        setProperty(statsEcho, '--stats-echo-opacity', `${(0.035 + (1 - Math.abs(progress - 0.5) * 2) * 0.06).toFixed(4)}`);
        debugValues.push(`stats ${progress.toFixed(3)}`);
      }
    }

    if (finaleWatermark) {
      const footer = finaleWatermark.closest('[data-finale-scene]');
      if (footer && gate.has(footer)) {
        const rect = footer.getBoundingClientRect();
        const progress = clamp((viewportHeight - rect.top) / Math.max(viewportHeight + rect.height, 1));
        setProperty(finaleWatermark, '--footer-watermark-x', `${(-7 + progress * 14).toFixed(3)}%`);
        setProperty(finaleWatermark, '--footer-watermark-y', `${((0.5 - progress) * 42).toFixed(2)}px`);
        debugValues.push(`footer ${progress.toFixed(3)}`);
      }
    }
  };

  const resizeObserver = 'ResizeObserver' in window
    ? new ResizeObserver(() => requestFrame())
    : null;
  if (faqScene) resizeObserver?.observe(faqScene);
  finaleScenes.forEach(scene => resizeObserver?.observe(scene));

  return {
    invalidate() {
      viewportWidth = window.innerWidth;
      viewportHeight = window.innerHeight;
    },
    update() {
      viewportWidth = window.innerWidth;
      viewportHeight = window.innerHeight;
      const debugValues = [`scroll ${Math.round(window.scrollY)}`];
      updateDrift(debugValues);
      updateFaq(debugValues);
      updateFinale(debugValues);
      debug.update(debugValues);
    },
    destroy() {
      gate.destroy();
      resizeObserver?.disconnect();
      debug.destroy();

      driftElements.forEach(element => clearProperties(element, ['--scroll-drift-x', '--scroll-drift-y', '--scroll-drift-rotate']));
      clearProperties(driftSection, ['--scroll-word-progress', '--scroll-word-focus', '--scroll-word-alpha', '--scroll-word-light-x', '--scroll-word-ring-y', '--scroll-word-ring-scale']);
      clearProperties(faqScene, ['--faq-scene-progress', '--faq-scene-focus', '--faq-glow-x', '--faq-orbit-rotate', '--faq-orbit-y']);
      clearProperties(faqHeading, ['--faq-heading-enter', '--faq-heading-focus', '--faq-title-x-a', '--faq-title-x-b', '--faq-copy-y']);
      faqItems.forEach(item => {
        clearProperties(item, ['--faq-row-x', '--faq-row-y', '--faq-row-scale', '--faq-row-opacity', '--faq-line-progress']);
        item.classList.remove('is-scroll-entering', 'is-scroll-settled');
        delete item.dataset.faqScrollEntered;
      });
      finaleHeadings.forEach(heading => {
        clearProperties(heading, ['--finale-enter', '--finale-focus', '--finale-title-x-a', '--finale-title-x-b', '--finale-copy-y']);
        delete heading.dataset.finaleHeadingIndex;
      });
      finaleStats.forEach(item => {
        clearProperties(item, ['--stat-x', '--stat-y', '--stat-scale', '--stat-opacity', '--stat-number-y']);
        item.classList.remove('is-scroll-entering', 'is-scroll-settled');
        delete item.dataset.finaleEntered;
      });
      clearProperties(statsEcho, ['--stats-echo-x', '--stats-echo-opacity']);
      clearProperties(finaleWatermark, ['--footer-watermark-x', '--footer-watermark-y']);
    },
  };
}
