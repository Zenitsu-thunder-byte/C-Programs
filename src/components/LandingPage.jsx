import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { AnimatePresence, useReducedMotion } from 'framer-motion';
import { useAccessibleDialog } from '../hooks';
import {
  useLandingReveals,
  useLandingSmoothScroll,
  useLandingScrollLock,
  useLocalClock,
  useOpeningReveal,
} from '../hooks/useLandingExperience';
import GrowthHero from './landing/GrowthHero';
import LandingSections from './landing/LandingSections';
import {
  LandingFooter,
  MobileStartBar,
  NavigationOverlay,
  OpeningLoader,
  PublicHeader,
} from './landing/LandingChrome';
import '../styles/landing.css';

const loadAuthModal = () => import('./landing/AuthModal');
const AuthModal = lazy(loadAuthModal);

function AuthModalLoading({ mode }) {
  const action = mode === 'signin' ? 'sign in' : 'account setup';
  return (
    <div className={`lumora-auth-overlay lumora-auth-overlay--${mode}`} role="status" aria-live="polite">
      <div className={`lumora-auth-shell lumora-auth-shell--${mode} lumora-auth-shell--loading`}>
        <div className="lumora-auth-loading">
          <span className="lumora-auth-loading__seed" aria-hidden="true">✦</span>
          <b>Opening secure {action}</b>
          <small>Preparing your Garden Gate.</small>
        </div>
      </div>
    </div>
  );
}

export default function LandingPage({ initialAuthMode = null, onInitialAuthModeConsumed, onEnter, onPrepareApp }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeMenu, setActiveMenu] = useState(0);
  const [authMode, setAuthMode] = useState(null);
  const authTriggerRef = useRef(null);
  const menuButtonRef = useRef(null);
  const navDialogRef = useRef(null);
  const firstNavItemRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const { loaderLeaving, loaderDone } = useOpeningReveal(reduceMotion);
  const { timeText, dateText } = useLocalClock();
  const scrollLocked = !loaderDone || menuOpen || Boolean(authMode);

  const smoothScrollTo = useLandingSmoothScroll({
    enabled: loaderDone,
    locked: scrollLocked,
    reduceMotion,
  });

  useLandingScrollLock({
    loaderDone,
    menuOpen,
    authOpen: Boolean(authMode),
  });
  useLandingReveals(loaderDone);

  useEffect(() => {
    if (!loaderDone || !initialAuthMode) return;
    onPrepareApp?.();
    authTriggerRef.current = menuButtonRef.current;
    setMenuOpen(false);
    setAuthMode(initialAuthMode);
    onInitialAuthModeConsumed?.();
  }, [initialAuthMode, loaderDone, onInitialAuthModeConsumed, onPrepareApp]);

  useAccessibleDialog({
    active: menuOpen,
    containerRef: navDialogRef,
    initialFocusRef: firstNavItemRef,
    returnFocusRef: menuButtonRef,
    onClose: () => setMenuOpen(false),
    lockScroll: false,
  });

  useEffect(() => {
    if (!menuOpen || !navDialogRef.current) return undefined;
    const overlay = navDialogRef.current;
    const siblings = [...(overlay.parentElement?.children || [])].filter(node => node !== overlay);
    const previous = siblings.map(node => ({
      node,
      inert: node.inert,
      ariaHidden: node.getAttribute('aria-hidden'),
    }));
    siblings.forEach(node => {
      node.inert = true;
      node.setAttribute('aria-hidden', 'true');
    });
    return () => previous.forEach(({ node, inert, ariaHidden }) => {
      node.inert = inert;
      if (ariaHidden === null) node.removeAttribute('aria-hidden');
      else node.setAttribute('aria-hidden', ariaHidden);
    });
  }, [menuOpen]);

  const scrollToId = id => {
    setMenuOpen(false);
    window.setTimeout(() => smoothScrollTo(id), 80);
  };

  const openAuth = mode => {
    onPrepareApp?.();
    const activeElement = document.activeElement;
    authTriggerRef.current = activeElement instanceof HTMLElement ? activeElement : null;
    setMenuOpen(false);
    setAuthMode(mode);
  };

  return (
    <div className={`lumora-landing ${loaderDone ? 'is-ready' : ''}`}>
      <a className="skip-link" href="#landing-main-content">Skip to main content</a>
      {!loaderDone && <OpeningLoader leaving={loaderLeaving} />}

      <PublicHeader
        dateText={dateText}
        menuButtonRef={menuButtonRef}
        menuOpen={menuOpen}
        openAuth={openAuth}
        openMenu={() => setMenuOpen(true)}
        scrollToId={scrollToId}
        timeText={timeText}
      />

      <main id="landing-main-content" tabIndex={-1}>
        <GrowthHero onStart={() => openAuth('signup')} />
        <LandingSections openAuth={openAuth} scrollToId={scrollToId} />
      </main>

      <MobileStartBar authOpen={Boolean(authMode)} openAuth={openAuth} />
      <LandingFooter openAuth={openAuth} scrollToId={scrollToId} />

      <NavigationOverlay
        activeMenu={activeMenu}
        firstNavItemRef={firstNavItemRef}
        menuOpen={menuOpen}
        navDialogRef={navDialogRef}
        onActiveMenuChange={setActiveMenu}
        onClose={() => setMenuOpen(false)}
        openAuth={openAuth}
        reduceMotion={reduceMotion}
        scrollToId={scrollToId}
        timeText={timeText}
      />

      <Suspense fallback={authMode ? <AuthModalLoading mode={authMode} /> : null}>
        <AnimatePresence>
          {authMode && (
            <AuthModal
              mode={authMode}
              onModeChange={setAuthMode}
              onClose={() => setAuthMode(null)}
              onSuccess={onEnter}
              returnFocusRef={authTriggerRef}
              fallbackFocusRef={menuButtonRef}
            />
          )}
        </AnimatePresence>
      </Suspense>
    </div>
  );
}
