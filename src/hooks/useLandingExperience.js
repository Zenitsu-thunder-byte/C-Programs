import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Lenis from 'lenis';
import { createLandingScrollChapters } from '../motion/landingScrollChapters.js';

function prefersNativeLandingScroll() {
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  const lowMemory = Number(navigator.deviceMemory || 8) <= 4;
  const fewCores = Number(navigator.hardwareConcurrency || 8) <= 4;
  const coarsePointer = window.matchMedia('(pointer: coarse)').matches;
  return Boolean(connection?.saveData || lowMemory || fewCores || coarsePointer);
}
export function useOpeningReveal(reduceMotion) {
  const [loaderLeaving, setLoaderLeaving] = useState(false);
  const [loaderDone, setLoaderDone] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);

    let cancelled = false;
    let paintFrame = 0;
    let exitFrame = 0;
    let startTimer = 0;
    let doneTimer = 0;

    const beginExit = () => {
      if (cancelled) return;
      paintFrame = window.requestAnimationFrame(() => {
        exitFrame = window.requestAnimationFrame(() => {
          if (!cancelled) setLoaderLeaving(true);
        });
      });
    };

    startTimer = window.setTimeout(beginExit, reduceMotion ? 0 : 260);
    doneTimer = window.setTimeout(() => {
      if (!cancelled) setLoaderDone(true);
    }, reduceMotion ? 100 : 680);

    return () => {
      cancelled = true;
      window.clearTimeout(startTimer);
      window.clearTimeout(doneTimer);
      window.cancelAnimationFrame(paintFrame);
      window.cancelAnimationFrame(exitFrame);
    };
  }, [reduceMotion]);

  return { loaderLeaving, loaderDone };
}

export function useLandingScrollLock({ loaderDone, menuOpen, authOpen }) {
  useEffect(() => {
    const locked = !loaderDone || menuOpen || authOpen;
    document.documentElement.classList.toggle('lumora-scroll-locked', locked);
    return () => document.documentElement.classList.remove('lumora-scroll-locked');
  }, [authOpen, loaderDone, menuOpen]);
}

export function useLandingSmoothScroll({ enabled, locked, reduceMotion }) {
  const lenisRef = useRef(null);

  const scrollTo = useCallback((target, options = {}) => {
    const element = typeof target === 'string'
      ? document.querySelector(target.startsWith('#') ? target : `#${target}`)
      : target;
    if (!element) return;

    const lenis = lenisRef.current;
    if (lenis && !reduceMotion) {
      lenis.scrollTo(element, {
        offset: options.offset ?? -12,
        duration: options.duration ?? 1.18,
        force: true,
      });
      return;
    }

    element.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }, [reduceMotion]);

  useEffect(() => {
    if (!enabled || reduceMotion) return undefined;

    if (prefersNativeLandingScroll()) {
      document.documentElement.classList.add('lumora-native-smooth-scroll');
      return () => document.documentElement.classList.remove('lumora-native-smooth-scroll');
    }

    let frameId = 0;
    let scrollIdleTimer = 0;
    let chapters = null;

    const runVisualFrame = () => {
      frameId = 0;
      if (document.visibilityState !== 'hidden') chapters?.update();
    };

    const requestFrame = () => {
      if (document.visibilityState === 'hidden' || frameId) return;
      frameId = window.requestAnimationFrame(runVisualFrame);
    };

    const markScrollActivity = () => {
      document.documentElement.classList.add('lumora-is-scrolling');
      window.clearTimeout(scrollIdleTimer);
      scrollIdleTimer = window.setTimeout(() => {
        document.documentElement.classList.remove('lumora-is-scrolling');
      }, 140);
      requestFrame();
    };

    const lenis = new Lenis({
      autoRaf: true,
      duration: 0.92,
      easing: value => 1 - Math.pow(1 - value, 4),
      smoothWheel: true,
      syncTouch: false,
      wheelMultiplier: 0.88,
      touchMultiplier: 1,
      overscroll: true,
      prevent: node => Boolean(node.closest?.('[data-lenis-prevent], textarea, select, input[type="range"]')),
    });
    lenisRef.current = lenis;
    document.documentElement.classList.add('lumora-has-smooth-scroll');
    lenis.on('scroll', markScrollActivity);

    chapters = createLandingScrollChapters({ requestFrame });
    chapters.invalidate();
    requestFrame();

    const handleResize = () => {
      chapters?.invalidate();
      lenis.resize();
      requestFrame();
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        if (frameId) window.cancelAnimationFrame(frameId);
        frameId = 0;
        return;
      }
      lenis.resize();
      chapters?.invalidate();
      requestFrame();
    };

    const handleAnchorClick = event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const origin = event.target instanceof Element ? event.target : null;
      const anchor = origin?.closest('a[href^="#"]');
      if (!anchor || anchor.classList.contains('skip-link')) return;
      const hash = anchor.getAttribute('href');
      if (!hash || hash === '#') return;
      const target = document.querySelector(hash);
      if (!target) return;
      event.preventDefault();
      scrollTo(target);
    };

    document.addEventListener('click', handleAnchorClick);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('orientationchange', handleResize, { passive: true });

    return () => {
      document.removeEventListener('click', handleAnchorClick);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      if (frameId) window.cancelAnimationFrame(frameId);
      window.clearTimeout(scrollIdleTimer);
      chapters?.destroy();
      lenis.destroy();
      lenisRef.current = null;
      document.documentElement.classList.remove('lumora-has-smooth-scroll', 'lumora-is-scrolling');
    };
  }, [enabled, reduceMotion, scrollTo]);

  useEffect(() => {
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (locked) lenis.stop();
    else lenis.start();
  }, [locked]);

  return scrollTo;
}
export function useLandingReveals(enabled) {
  useEffect(() => {
    if (!enabled) return undefined;
    const elements = [...document.querySelectorAll('.lumora-landing [data-reveal]')];
    if (!elements.length) return undefined;

    const reveal = element => {
      element.dataset.revealed = 'true';
    };

    // Only reveal content that is already genuinely visible after the opening
    // loader. Everything else waits until it reaches the visual trigger line.
    elements.forEach(element => {
      const rect = element.getBoundingClientRect();
      if (rect.top < window.innerHeight * .82 && rect.bottom > 0) reveal(element);
    });

    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        reveal(entry.target);
        observer.unobserve(entry.target);
      });
    }, {
      threshold: 0.2,
      rootMargin: '0px 0px -14% 0px',
    });

    elements.forEach(element => {
      if (element.dataset.revealed !== 'true') observer.observe(element);
    });

    const safety = window.setTimeout(() => {
      elements.forEach(element => {
        if (element.dataset.revealed !== 'true') reveal(element);
      });
    }, 20000);

    return () => {
      observer.disconnect();
      window.clearTimeout(safety);
    };
  }, [enabled]);
}

export function useLocalClock() {
  const [clock, setClock] = useState(() => new Date());

  useEffect(() => {
    let intervalId = 0;
    const now = new Date();
    const delayToNextMinute = (60 - now.getSeconds()) * 1000 - now.getMilliseconds();
    const timeoutId = window.setTimeout(() => {
      setClock(new Date());
      intervalId = window.setInterval(() => setClock(new Date()), 60_000);
    }, Math.max(delayToNextMinute, 250));

    return () => {
      window.clearTimeout(timeoutId);
      window.clearInterval(intervalId);
    };
  }, []);

  return useMemo(() => {
    let hours = clock.getHours();
    const suffix = hours >= 12 ? 'pm' : 'am';
    hours = hours % 12 || 12;
    return {
      timeText: `${hours}:${String(clock.getMinutes()).padStart(2, '0')}${suffix}`,
      dateText: `${clock.getDate()} ${clock.toLocaleString('en-GB', { month: 'long' })}, ${clock.getFullYear()}`,
    };
  }, [clock]);
}
