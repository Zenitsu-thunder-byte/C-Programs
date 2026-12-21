import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, Check, Leaf, LogIn, ShieldCheck, Sparkles, Sprout } from 'lucide-react';
import { markAppIntroSeen, readAppIntroSeen } from '../../appMode';
import '../../styles/app-entry.css';

const loadAuthModal = () => import('../landing/AuthModal');
const AuthModal = lazy(loadAuthModal);

const SCREENS = [
  {
    eyebrow: 'YOUR DAY, MADE VISIBLE',
    title: 'Grow what matters.',
    copy: 'Choose a few meaningful routines. Florivow keeps the next step clear instead of turning your day into a crowded checklist.',
    Icon: Sprout,
    metric: 'TODAY',
    detail: 'A calm plan for the actions that matter now.',
  },
  {
    eyebrow: 'A GARDEN THAT RESPONDS',
    title: 'Every action waters your world.',
    copy: 'Complete routines, earn water and seeds, then plant, grow, and harvest a garden that reflects the work you actually did.',
    Icon: Leaf,
    metric: 'GARDEN',
    detail: 'Progress becomes something you can see and care for.',
  },
  {
    eyebrow: 'PROGRESS WITHOUT PRESSURE',
    title: 'Build a life that blooms.',
    copy: 'See streaks, achievements, and growth over time without being punished for imperfect days. Return, continue, and keep growing.',
    Icon: Sparkles,
    metric: 'PROGRESS',
    detail: 'Small actions become a longer story.',
  },
];

function AppAuthFallback({ mode }) {
  return (
    <div className={`lumora-auth-overlay lumora-auth-overlay--${mode}`} role="status" aria-live="polite">
      <div className={`lumora-auth-shell lumora-auth-shell--${mode} lumora-auth-shell--loading`}>
        <div className="lumora-auth-loading">
          <span className="lumora-auth-loading__seed" aria-hidden="true">✦</span>
          <b>Opening Garden Gate</b>
          <small>Preparing secure {mode === 'signin' ? 'sign in' : 'account setup'}.</small>
        </div>
      </div>
    </div>
  );
}

export default function AppWelcome({ initialAuthMode = null, onInitialAuthModeConsumed, onEnter, onPrepareApp }) {
  const reduceMotion = useReducedMotion();
  const [step, setStep] = useState(() => readAppIntroSeen() ? SCREENS.length - 1 : 0);
  const [introSeen, setIntroSeen] = useState(() => readAppIntroSeen());
  const [authMode, setAuthMode] = useState(null);
  const authTriggerRef = useRef(null);
  const firstActionRef = useRef(null);
  const screen = SCREENS[step];
  const isLast = step === SCREENS.length - 1;

  const rememberIntro = () => {
    if (introSeen) return;
    markAppIntroSeen();
    setIntroSeen(true);
  };

  const openAuth = mode => {
    rememberIntro();
    onPrepareApp?.();
    const activeElement = document.activeElement;
    authTriggerRef.current = activeElement instanceof HTMLElement ? activeElement : firstActionRef.current;
    setAuthMode(mode === 'signin' ? 'signin' : 'signup');
  };

  useEffect(() => {
    if (!initialAuthMode) return;
    rememberIntro();
    onPrepareApp?.();
    setAuthMode(initialAuthMode === 'signin' ? 'signin' : 'signup');
    onInitialAuthModeConsumed?.();
    // The requested mode is consumed once; storage state is intentionally not a dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialAuthMode, onInitialAuthModeConsumed, onPrepareApp]);

  return (
    <main className="florivow-app-entry lumora-landing" id="app-entry-main" tabIndex={-1}>
      <a className="skip-link" href="#app-entry-actions">Skip to actions</a>
      <div className="florivow-app-entry__ambient" aria-hidden="true"><i/><i/><i/></div>

      <header className="florivow-app-entry__header">
        <div className="florivow-app-entry__brand" aria-label="Florivow">
          <span><Sprout size={21}/></span>
          <div><b>Florivow</b><small>MINDFUL GARDEN OS</small></div>
        </div>
        <button type="button" className="florivow-app-entry__signin" onClick={event => { authTriggerRef.current = event.currentTarget; openAuth('signin'); }}>
          <LogIn size={16}/> Sign in
        </button>
      </header>

      <section className="florivow-app-entry__stage" aria-labelledby="app-entry-title">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={step}
            className="florivow-app-entry__copy"
            initial={reduceMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
            transition={{ duration: reduceMotion ? 0.01 : 0.34, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="florivow-app-entry__eyebrow">{screen.eyebrow}</p>
            <h1 id="app-entry-title">{screen.title}</h1>
            <p className="florivow-app-entry__description">{screen.copy}</p>

            <div className="florivow-app-entry__promise">
              <ShieldCheck size={17}/>
              <span>Designed for calm progress, private data, and a garden you control.</span>
            </div>
          </motion.div>
        </AnimatePresence>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`visual-${step}`}
            className="florivow-app-entry__visual"
            initial={reduceMotion ? false : { opacity: 0, scale: 0.96, rotate: -1.5 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 1.02, rotate: 1 }}
            transition={{ duration: reduceMotion ? 0.01 : 0.42, ease: [0.22, 1, 0.36, 1] }}
            aria-hidden="true"
          >
            <div className="florivow-app-entry__orb"><screen.Icon size={44}/></div>
            <div className="florivow-app-entry__visual-card">
              <small>{screen.metric}</small>
              <b>{step === 0 ? '3 gentle actions' : step === 1 ? '2 plants growing' : 'A stronger week'}</b>
              <span>{screen.detail}</span>
              <div className="florivow-app-entry__mini-grid">
                <i/><i/><i/><i/><i/><i/>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </section>

      <footer className="florivow-app-entry__footer" id="app-entry-actions">
        <div className="florivow-app-entry__progress" aria-label={`Welcome step ${step + 1} of ${SCREENS.length}`}>
          {SCREENS.map((item, index) => (
            <button
              type="button"
              key={item.title}
              className={index === step ? 'is-active' : index < step ? 'is-complete' : ''}
              onClick={() => setStep(index)}
              aria-label={`Go to welcome step ${index + 1}`}
              aria-current={index === step ? 'step' : undefined}
            ><span>{index < step ? <Check size={11}/> : null}</span></button>
          ))}
        </div>

        <div className="florivow-app-entry__actions">
          {!introSeen && !isLast ? (
            <button type="button" className="florivow-app-entry__skip" onClick={() => { rememberIntro(); setStep(SCREENS.length - 1); }}>Skip intro</button>
          ) : <span aria-hidden="true"/>}

          {!isLast ? (
            <button ref={firstActionRef} type="button" className="florivow-app-entry__primary" onClick={() => setStep(current => Math.min(current + 1, SCREENS.length - 1))}>
              Continue <ArrowRight size={17}/>
            </button>
          ) : (
            <div className="florivow-app-entry__final-actions">
              <button ref={firstActionRef} type="button" className="florivow-app-entry__primary" onClick={event => { authTriggerRef.current = event.currentTarget; openAuth('signup'); }}>
                Create my garden <ArrowRight size={17}/>
              </button>
              <button type="button" className="florivow-app-entry__secondary" onClick={event => { authTriggerRef.current = event.currentTarget; openAuth('signin'); }}>
                I already have an account
              </button>
            </div>
          )}
        </div>
      </footer>

      <Suspense fallback={authMode ? <AppAuthFallback mode={authMode}/> : null}>
        <AnimatePresence>
          {authMode && (
            <AuthModal
              mode={authMode}
              onModeChange={setAuthMode}
              onClose={() => setAuthMode(null)}
              onSuccess={onEnter}
              returnFocusRef={authTriggerRef}
              fallbackFocusRef={firstActionRef}
            />
          )}
        </AnimatePresence>
      </Suspense>
    </main>
  );
}
