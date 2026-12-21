import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { ArrowRight, Camera, Droplets, Leaf, Play, Sparkles, Sun } from 'lucide-react';
import {
  SCENE_STARTS,
  STAGE_COPY,
  STAGE_LABELS,
  STAGE_TONES,
  STORY_PLAYBACK_END,
  TOTAL_STORY_DURATION,
} from './landingData';
import { GROWTH_VIDEO_SOURCES, getBrowserGrowthVideoPolicy } from './growthVideoPolicy';

const HERO_WORDS = 'Grow habits into a garden you can see.'.split(' ');

function stageFromTime(currentTime) {
  let next = 0;
  for (let index = 0; index < SCENE_STARTS.length; index += 1) {
    if (currentTime >= SCENE_STARTS[index]) next = index;
    else break;
  }
  return next;
}

export default function GrowthHero({ onStart }) {
  const trackRef = useRef(null);
  const videoRef = useRef(null);
  const gardenPortalRef = useRef(null);
  const growthUiRef = useRef(null);
  const progressFillRef = useRef(null);
  const progressTextRef = useRef(null);
  const lastAppliedRef = useRef(-1);
  const [stage, setStage] = useState(0);
  const initialVideoPolicyRef = useRef(null);
  if (!initialVideoPolicyRef.current) initialVideoPolicyRef.current = getBrowserGrowthVideoPolicy();
  const [ready, setReady] = useState(false);
  const [videoMode, setVideoMode] = useState(initialVideoPolicyRef.current.mode);
  const [videoSource, setVideoSource] = useState('');
  const [sceneTransitioning, setSceneTransitioning] = useState(false);
  const stageRef = useRef(0);
  const sceneTransitionTimerRef = useRef(0);
  const reduceMotion = useReducedMotion();

  const updateStageFromTime = currentTime => {
    const next = stageFromTime(currentTime);
    if (stageRef.current === next) return;
    stageRef.current = next;
    setStage(next);
    setSceneTransitioning(true);
    window.clearTimeout(sceneTransitionTimerRef.current);
    sceneTransitionTimerRef.current = window.setTimeout(() => setSceneTransitioning(false), 460);
  };

  useEffect(() => () => window.clearTimeout(sceneTransitionTimerRef.current), []);

  // The hero already owns its primary actions. Hide the persistent mobile CTA
  // while this full-screen story is visible so it cannot cover stage controls.
  useEffect(() => {
    const track = trackRef.current;
    if (!track || !('IntersectionObserver' in window)) return undefined;
    const observer = new IntersectionObserver(([entry]) => {
      document.documentElement.classList.toggle('lumora-growth-in-view', entry.isIntersecting);
    }, { threshold: 0.01 });
    observer.observe(track);
    return () => {
      observer.disconnect();
      document.documentElement.classList.remove('lumora-growth-in-view');
    };
  }, []);

  // Paint the poster first, then attach an adaptive source once the browser is idle.
  // Data-saver, 2G and very low-memory devices stay poster-only until the user opts in.
  useEffect(() => {
    const policy = initialVideoPolicyRef.current;
    if (policy.mode === 'poster' || reduceMotion) return undefined;

    let idleId = 0;
    let timeoutId = 0;
    const attachSource = () => setVideoSource(policy.source);

    if ('requestIdleCallback' in window) {
      idleId = window.requestIdleCallback(attachSource, { timeout: 700 });
    } else {
      timeoutId = window.setTimeout(attachSource, 160);
    }

    return () => {
      if (idleId && 'cancelIdleCallback' in window) window.cancelIdleCallback(idleId);
      window.clearTimeout(timeoutId);
    };
  }, [reduceMotion]);

  // Metadata is enough for the initial composition. Promote the video to eager
  // buffering only after genuine user intent, avoiding a large automatic download.
  useEffect(() => {
    const video = videoRef.current;
    if (!videoSource || !video) return undefined;

    let promoted = false;
    const promotePreload = () => {
      if (promoted) return;
      promoted = true;
      video.preload = 'auto';
      if (video.readyState === 0) video.load();
      removeListeners();
    };

    const removeListeners = () => {
      window.removeEventListener('wheel', promotePreload);
      window.removeEventListener('touchstart', promotePreload);
      window.removeEventListener('pointerdown', promotePreload);
      window.removeEventListener('keydown', promotePreload);
    };

    if (reduceMotion) return removeListeners;

    window.addEventListener('wheel', promotePreload, { passive: true, once: true });
    window.addEventListener('touchstart', promotePreload, { passive: true, once: true });
    window.addEventListener('pointerdown', promotePreload, { passive: true, once: true });
    window.addEventListener('keydown', promotePreload, { once: true });

    return removeListeners;
  }, [reduceMotion, videoSource]);

  // A soft moving mask colour-grades the exact film already on screen.
  // There is no second image or second video, so the reveal stays perfectly aligned
  // while uncovering richer light and depth without extra decoding overhead.
  useEffect(() => {
    const surface = trackRef.current?.querySelector('.lumora-growth-sticky');
    const reveal = gardenPortalRef.current;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const fullVisualMode = initialVideoPolicyRef.current.mode === 'desktop' && window.innerWidth > 1180;

    if (!surface || !reveal || reduceMotion || !finePointer || !fullVisualMode || getComputedStyle(reveal).display === 'none') return undefined;

    let frame = 0;
    let currentX = surface.clientWidth * 0.7;
    let currentY = surface.clientHeight * 0.5;
    let targetX = currentX;
    let targetY = currentY;
    let previousTargetX = targetX;
    let previousTargetY = targetY;
    let velocityX = 0;
    let velocityY = 0;
    let radiusX = 215;
    let radiusY = 150;
    let shiftX = 0;
    let shiftY = 0;

    const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

    const render = () => {
      const deltaX = targetX - currentX;
      const deltaY = targetY - currentY;

      currentX += deltaX * 0.12;
      currentY += deltaY * 0.12;
      velocityX *= 0.78;
      velocityY *= 0.78;

      const speed = clamp(Math.hypot(velocityX, velocityY), 0, 90);
      const baseRadiusX = clamp(surface.clientWidth * 0.17, 175, 245);
      const baseRadiusY = clamp(surface.clientHeight * 0.17, 125, 185);
      const targetRadiusX = baseRadiusX + speed * 0.24;
      const targetRadiusY = baseRadiusY + speed * 0.08;
      radiusX += (targetRadiusX - radiusX) * 0.1;
      radiusY += (targetRadiusY - radiusY) * 0.1;

      const normalizedX = currentX / Math.max(surface.clientWidth, 1) - 0.5;
      const normalizedY = currentY / Math.max(surface.clientHeight, 1) - 0.5;
      const targetShiftX = normalizedX * -5;
      const targetShiftY = normalizedY * -3;
      shiftX += (targetShiftX - shiftX) * 0.08;
      shiftY += (targetShiftY - shiftY) * 0.08;

      reveal.style.setProperty('--reveal-x', `${currentX}px`);
      reveal.style.setProperty('--reveal-y', `${currentY}px`);
      reveal.style.setProperty('--reveal-rx', `${radiusX}px`);
      reveal.style.setProperty('--reveal-ry', `${radiusY}px`);
      reveal.style.setProperty('--reveal-shift-x', `${shiftX}px`);
      reveal.style.setProperty('--reveal-shift-y', `${shiftY}px`);
      reveal.style.setProperty('--reveal-bloom', `${0.2 + speed / 420}`);

      const stillMoving = Math.abs(deltaX) > 0.12 || Math.abs(deltaY) > 0.12 ||
        Math.abs(targetRadiusX - radiusX) > 0.08 || Math.abs(targetRadiusY - radiusY) > 0.08;

      // A stationary pointer does not need a permanent animation loop. New
      // pointer movement restarts rendering through updateTarget below.
      if (stillMoving) frame = window.requestAnimationFrame(render);
      else frame = 0;
    };

    const updateTarget = event => {
      const rect = surface.getBoundingClientRect();
      targetX = clamp(event.clientX - rect.left, 0, rect.width);
      targetY = clamp(event.clientY - rect.top, 0, rect.height);
      velocityX += targetX - previousTargetX;
      velocityY += targetY - previousTargetY;
      previousTargetX = targetX;
      previousTargetY = targetY;
      reveal.classList.add('is-active');
      if (!frame) frame = window.requestAnimationFrame(render);
    };

    const leave = () => {
      reveal.classList.remove('is-active');
      if (!frame) frame = window.requestAnimationFrame(render);
    };

    surface.addEventListener('pointerenter', updateTarget);
    surface.addEventListener('pointermove', updateTarget, { passive: true });
    surface.addEventListener('pointerleave', leave);

    return () => {
      window.cancelAnimationFrame(frame);
      surface.removeEventListener('pointerenter', updateTarget);
      surface.removeEventListener('pointermove', updateTarget);
      surface.removeEventListener('pointerleave', leave);
    };
  }, [reduceMotion]);

  const seek = index => {
    const video = videoRef.current;
    const track = trackRef.current;
    if (!video || !Number.isFinite(video.duration) || video.duration <= 0) return;
    // Nudge chapter seeks inside the selected scene instead of landing exactly
    // on an edit boundary, where decoder rounding can show the previous label.
    const targetTime = (SCENE_STARTS[index] ?? 0) + (index > 0 ? .14 : 0);
    const clamped = Math.min(Math.max(targetTime, 0), Math.max(Math.min(video.duration, STORY_PLAYBACK_END) - 0.02, 0));

    if (reduceMotion || !track) {
      video.currentTime = clamped;
      if (reduceMotion) void video.play().catch(() => undefined);
      updateStageFromTime(clamped);
      return;
    }

    const rect = track.getBoundingClientRect();
    const trackTop = window.scrollY + rect.top;
    const scrollable = Math.max(track.offsetHeight - window.innerHeight, 1);
    const progress = STORY_PLAYBACK_END > 0 ? clamped / STORY_PLAYBACK_END : index / Math.max(STAGE_COPY.length - 1, 1);
    updateStageFromTime(clamped);
    window.scrollTo({
      top: trackTop + progress * scrollable,
      behavior: 'smooth',
    });
  };

  // Scrub the pinned film from the latest compositor scroll position. The hero
  // uses native wheel handling (see data-lenis-prevent below), while the rest of
  // the landing page keeps Lenis. This avoids stacking two smoothing loops over
  // the decoder and never builds a queue of stale intermediate seeks.
  useEffect(() => {
    if (reduceMotion) return undefined;
    const track = trackRef.current;
    const video = videoRef.current;
    const sticky = track?.querySelector('.lumora-growth-sticky');
    const ui = growthUiRef.current;
    const fill = progressFillRef.current;
    const percentage = progressTextRef.current;
    if (!track || !video || !sticky) return undefined;

    let raf = 0;
    let scrollEndTimer = 0;
    let seekTimer = 0;
    let seekFallbackTimer = 0;
    let currentProgress = 0;
    let pendingSeekTime = null;
    let seekInFlight = false;
    let lastSeekAt = 0;
    let metadataInitialized = false;
    let destroyed = false;
    let trackActive = true;

    // Source film is 24fps (41.6ms/frame). Matching the dedupe threshold and seek
    // cadence to that native rate avoids redundant seeks and keeps every scrub step
    // landing on an actual frame boundary.
    const frameDuration = 1 / 24;
    // Full-screen desktop composition is the expensive path. Updating it at
    // roughly 12fps while keeping only the latest target avoids saturating the
    // decoder; the smaller mobile film can follow its native frame cadence.
    const minimumSeekInterval = initialVideoPolicyRef.current.mode === 'desktop' ? 84 : 42;

    const measureProgress = () => {
      const rect = track.getBoundingClientRect();
      const scrollable = Math.max(track.offsetHeight - window.innerHeight, 1);
      const scrolled = Math.min(Math.max(-rect.top, 0), scrollable);
      return scrolled / scrollable;
    };

    const getDuration = () => Number.isFinite(video.duration) && video.duration > 0
      ? Math.min(video.duration, STORY_PLAYBACK_END)
      : TOTAL_STORY_DURATION;

    const progressToTime = progress => progress * Math.max(getDuration() - 0.02, 0);

    const updateProgressUi = progress => {
      const value = Math.round(progress * 100);
      if (fill) fill.style.transform = `scaleX(${progress})`;
      if (percentage) percentage.textContent = `${String(value).padStart(2, '0')}%`;
      if (ui) ui.classList.toggle('is-progressing', stageFromTime(progress * TOTAL_STORY_DURATION) > 0 || progress > 0.06);
    };

    const applyPendingSeek = () => {
      window.clearTimeout(seekTimer);
      if (destroyed || pendingSeekTime === null || video.readyState < 1 || seekInFlight || video.seeking) return;

      const elapsed = performance.now() - lastSeekAt;
      if (elapsed < minimumSeekInterval) {
        seekTimer = window.setTimeout(applyPendingSeek, minimumSeekInterval - elapsed);
        return;
      }

      const nextTime = pendingSeekTime;
      pendingSeekTime = null;
      if (!Number.isFinite(nextTime) || Math.abs(nextTime - lastAppliedRef.current) < frameDuration) return;

      try {
        if (!video.paused) video.pause();
        seekInFlight = true;
        video.currentTime = nextTime;
        lastAppliedRef.current = nextTime;
        lastSeekAt = performance.now();
        updateStageFromTime(nextTime);

        // Some browsers occasionally omit `seeked` during rapid paused scrubbing.
        window.clearTimeout(seekFallbackTimer);
        seekFallbackTimer = window.setTimeout(() => {
          seekInFlight = false;
          applyPendingSeek();
        }, 220);
      } catch {
        seekInFlight = false;
      }
    };

    const queueSeek = nextTime => {
      pendingSeekTime = nextTime;
      applyPendingSeek();
    };

    const render = () => {
      if (destroyed) return;
      raf = 0;
      currentProgress = measureProgress();
      updateProgressUi(currentProgress);
      queueSeek(progressToTime(currentProgress));
    };

    const requestRender = () => {
      if (!raf) raf = window.requestAnimationFrame(render);
    };

    const settleAtTarget = () => {
      sticky.classList.remove('is-scrubbing');
      requestRender();
    };

    const onScroll = () => {
      if (!trackActive) return;
      sticky.classList.add('is-scrubbing');
      window.clearTimeout(scrollEndTimer);
      scrollEndTimer = window.setTimeout(settleAtTarget, 120);
      requestRender();
    };

    const initialiseFromScroll = () => {
      if (metadataInitialized || video.readyState < 1) return;
      metadataInitialized = true;
      video.pause();
      currentProgress = measureProgress();
      updateProgressUi(currentProgress);
      queueSeek(progressToTime(currentProgress));
    };

    const onLoadedData = () => {
      setReady(true);
      initialiseFromScroll();
    };

    const onSeeked = () => {
      seekInFlight = false;
      window.clearTimeout(seekFallbackTimer);
      applyPendingSeek();
    };

    video.pause();
    video.addEventListener('loadedmetadata', initialiseFromScroll);
    video.addEventListener('loadeddata', onLoadedData);
    video.addEventListener('seeked', onSeeked);
    if (video.readyState >= 1) initialiseFromScroll();
    if (video.readyState >= 2) setReady(true);

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', requestRender, { passive: true });

    const trackObserver = 'IntersectionObserver' in window
      ? new IntersectionObserver(([entry]) => {
          trackActive = entry.isIntersecting;
          if (!trackActive) sticky.classList.remove('is-scrubbing');
        }, { rootMargin: '20% 0px 20% 0px' })
      : null;
    trackObserver?.observe(track);

    return () => {
      destroyed = true;
      window.cancelAnimationFrame(raf);
      window.clearTimeout(scrollEndTimer);
      window.clearTimeout(seekTimer);
      window.clearTimeout(seekFallbackTimer);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', requestRender);
      trackObserver?.disconnect();
      video.removeEventListener('loadedmetadata', initialiseFromScroll);
      video.removeEventListener('loadeddata', onLoadedData);
      video.removeEventListener('seeked', onSeeked);
    };
  }, [reduceMotion, videoSource]);

  // Reduced-motion path: normal playback
  useEffect(() => {
    if (!reduceMotion) return undefined;
    const video = videoRef.current;
    if (!video) return undefined;
    const onTime = () => {
      if (video.currentTime >= STORY_PLAYBACK_END - 0.04) {
        video.currentTime = 0;
        void video.play().catch(() => undefined);
        return;
      }
      updateStageFromTime(video.currentTime);
    };
    video.addEventListener('timeupdate', onTime);
    return () => video.removeEventListener('timeupdate', onTime);
  }, [reduceMotion]);

  const loadLightweightFilm = () => {
    setReady(false);
    setVideoMode('mobile');
    setVideoSource(GROWTH_VIDEO_SOURCES.mobile);
  };

  const posterOnly = videoMode === 'poster';
  const posterSource = '/florivow-growth-sprout-v2.webp';
  const copy = STAGE_COPY[stage];
  const stageTone = STAGE_TONES[stage] || STAGE_TONES[0];

  return (
    <section
      ref={trackRef}
      id="home"
      className={`lumora-growth-hero ${posterOnly ? 'is-poster-only' : reduceMotion ? 'is-reduced' : 'is-scrub'}`}
      data-lenis-prevent={!reduceMotion ? '' : undefined}
      aria-label="Florivow growth story"
    >
      <div
        className={`lumora-growth-sticky lumora-growth-stage-${stage + 1} ${sceneTransitioning ? 'is-scene-transitioning' : ''}`}
        style={{ '--growth-stage-tone': stageTone }}
      >
        <div className="lumora-growth-video-wrap">
          <video
            ref={videoRef}
            src={videoSource || undefined}
            muted
            autoPlay={Boolean(reduceMotion && videoSource)}
            loop={Boolean(reduceMotion)}
            playsInline
            preload={videoSource ? "metadata" : "none"}
            poster={posterSource}
            onLoadedData={event => {
              setReady(true);
              if (reduceMotion) void event.currentTarget.play().catch(() => undefined);
              else event.currentTarget.pause();
            }}
            className={`lumora-growth-video ${ready ? 'is-ready' : ''}`}
          />
          <div className="lumora-growth-cinematic-tone" aria-hidden="true" />
          <div className="lumora-growth-veil" />
          <div className="lumora-growth-scene-bridge" aria-hidden="true" />

          <div className="lumora-growth-live-hud" aria-hidden="true">
            <div className="lumora-growth-live-head">
              <span><i /> Live garden</span>
              <b className="font-plex">Day · 12</b>
            </div>

            <div className="lumora-growth-live-tools">
              <span className="is-active"><Droplets size={17} /></span>
              <span><Sun size={17} /></span>
              <span><Leaf size={17} /></span>
            </div>

            <div className="lumora-growth-ruler">
              <span>10cm</span>
              <span>5cm</span>
              <span>0cm</span>
            </div>

            <div className="lumora-growth-live-foot">
              <div>
                <strong>Keep going.</strong>
                <small>Consistency is water.</small>
              </div>
              <span><Camera size={14} /> Live feed</span>
            </div>
          </div>
        </div>

        <div ref={gardenPortalRef} className="lumora-growth-garden-portal" aria-hidden="true">
          <div className="lumora-growth-garden-colour" />
          <div className="lumora-growth-garden-light" />
          <div className="lumora-growth-garden-shade" />
          <div className="lumora-growth-garden-grain" />
        </div>

        <div className="lumora-growth-journal-mark" aria-hidden="true">
          <img src="/florivow-growth-sprout-v2.webp" alt="" decoding="async" />
          <div>
            <small>Live growth</small>
            <b>One action. One new leaf.</b>
            <span><Leaf size={12} /> Seed stage</span>
          </div>
        </div>

        <div ref={growthUiRef} className={`lumora-growth-ui ${stage > 0 ? 'is-progressing' : ''}`}>
          <div className="lumora-growth-topbar">
            <span className="lumora-glass-chip"><Sparkles size={13} /> Living habit garden</span>
            <span className="lumora-glass-chip lumora-growth-hint">
              {posterOnly ? 'Still image — data saver' : reduceMotion ? 'Autoplay story' : 'Scroll — video stays fixed'}
            </span>
            {posterOnly && (
              <button
                type="button"
                className="lumora-glass-chip lumora-growth-load-video"
                onClick={loadLightweightFilm}
              >
                Load motion
              </button>
            )}
          </div>

          {/* Middle stack stays inside the video frame; intro yields space as stages advance */}
          <div className="lumora-growth-middle">
            <div className="lumora-growth-intro">
              <p className="lumora-growth-eyebrow"><span />Small actions. Visible growth.</p>
              <h1 className="font-serif lumora-hero-word-reveal" aria-label="Grow habits into a garden you can see.">
                {HERO_WORDS.map((word, index) => (
                  <span
                    className="lumora-hero-word-mask"
                    key={`${word}-${index}`}
                    style={{ '--word-delay': `${index * 82}ms` }}
                    aria-hidden="true"
                  >
                    <span>{word}</span>
                  </span>
                ))}
              </h1>
              <p className="lumora-growth-lead">
                Complete the real habit, earn one drop, and choose what grows.
                Every leaf becomes proof of a day you actually lived.
              </p>
              <div className="lumora-growth-actions">
                <button className="lumora-pill lumora-pill--dark" type="button" onClick={onStart}>
                  Start growing <Leaf size={16} />
                </button>
                <a className="lumora-pill lumora-pill--glass" href="#system">
                  Explore the system <Play size={15} fill="currentColor" />
                </a>
              </div>
            </div>

            <div className={`lumora-growth-stage-panel ${copy.brand ? 'is-final-stage' : ''}`} key={stage}>
              <div className="lumora-growth-stage-meta">
                <p>{copy.eyebrow}</p>
                <div className="lumora-growth-stage-progress">
                  <div className="lumora-growth-dots" aria-hidden="true">
                    {STAGE_COPY.map((_, index) => (
                      <span key={index} className={index <= stage ? 'active' : ''} />
                    ))}
                  </div>
                  <b className="font-plex">{String(stage + 1).padStart(2, '0')} / 06</b>
                </div>
              </div>
              {copy.brand && (
                <div className="lumora-growth-final-brand" aria-label="Florivow">
                  <span><Leaf size={17} /></span>
                  <b className="font-serif">Florivow</b>
                </div>
              )}
              <h2 className="font-serif">{copy.title}</h2>
              <p className="lumora-growth-stage-body">{copy.body}</p>
              {copy.cta && (
                <button type="button" className="lumora-growth-video-cta" onClick={onStart}>
                  Start Growing <ArrowRight size={14} />
                </button>
              )}
            </div>
          </div>

          <div className="lumora-growth-bottom">
            <div className="lumora-growth-stage-tabs" aria-label="Growth stages">
              {STAGE_LABELS.map((label, index) => (
                <button
                  key={label}
                  type="button"
                  className={index === stage ? 'active' : ''}
                  onClick={() => seek(index)}
                >
                  <span className="font-plex">{String(index + 1).padStart(2, '0')}</span>
                  {label}
                </button>
              ))}
            </div>
            {!reduceMotion && !posterOnly && (
              <div className="lumora-growth-scroll-meter" aria-hidden="true">
                <span>Story</span>
                <div className="lumora-growth-scroll-track">
                  <i ref={progressFillRef} />
                </div>
                <b ref={progressTextRef} className="font-plex">00%</b>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
