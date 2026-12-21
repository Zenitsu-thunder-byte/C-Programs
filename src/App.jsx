import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import { useLocation, useNavigate } from 'react-router-dom';
import AppReliabilityNotice from './components/AppReliabilityNotice';
import { clearSession, getValidSession, updateStoredSession } from './auth';
import { refreshCloudAccountSession } from './cloudAuth';
import { hydrateCloudGarden } from './cloudGarden';
import { canRestoreCachedCloudSession } from './offlineSession';
import { APP_SURFACE_MODES, resolveFlorivowSurface } from './appMode';

const IS_NATIVE_APP_BUILD = import.meta.env.VITE_APP_MODE === 'app';
const loadLandingPage = IS_NATIVE_APP_BUILD ? null : () => import('./components/LandingPage');
const loadAppWelcome = () => import('./components/app/AppWelcome');
const loadAuthenticatedApp = () => import('./AuthenticatedApp');
const LandingPage = loadLandingPage ? lazy(loadLandingPage) : null;
const AppWelcome = lazy(loadAppWelcome);
const AuthenticatedApp = lazy(loadAuthenticatedApp);

const AUTHENTICATED_PATHS = new Set([
  '/today',
  '/garden',
  '/habits',
  '/plant',
  '/harvest',
  '/fitness',
  '/progress',
  '/profile',
  '/run',
]);

function AppLoadingFallback({ label = 'Loading Florivow.' } = {}) {
  return <main className="app-chunk-loader" role="status" aria-live="polite">
    <span className="app-chunk-loader__seed" aria-hidden="true">✦</span>
    <div>
      <b>Opening your garden</b>
      <span>{label}</span>
    </div>
  </main>;
}

export default function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const [surface] = useState(resolveFlorivowSurface);
  const isAppSurface = surface === APP_SURFACE_MODES.APP;
  const requestedPathRef = useRef(AUTHENTICATED_PATHS.has(location.pathname) ? location.pathname : '/today');
  const initialSessionRef = useRef(getValidSession());
  const [restoringCloud, setRestoringCloud] = useState(Boolean(initialSessionRef.current?.cloud));
  const [session, setSession] = useState(() => initialSessionRef.current?.cloud ? null : initialSessionRef.current);
  // Kept as a stable release-era name because demo conversion and session-expiry tests reference this handoff.
  const [requestedLandingAuthMode, setRequestedLandingAuthMode] = useState(null);

  useEffect(() => {
    document.documentElement.dataset.florivowSurface = surface;
    document.body.classList.toggle('florivow-app-surface', isAppSurface);
    return () => {
      delete document.documentElement.dataset.florivowSurface;
      document.body.classList.remove('florivow-app-surface');
    };
  }, [isAppSurface, surface]);

  useEffect(() => {
    const stored = initialSessionRef.current;
    if (!stored?.cloud) return undefined;
    const controller = new AbortController();

    (async () => {
      try {
        let refreshed = await refreshCloudAccountSession(stored);
        const hydration = await hydrateCloudGarden(refreshed, { signal: controller.signal });
        refreshed = updateStoredSession({ ...refreshed, cloudRevision: hydration.revision || refreshed.cloudRevision || '0' });
        if (!controller.signal.aborted) setSession(refreshed);
      } catch (error) {
        const connectionUnavailable = canRestoreCachedCloudSession({
          session: stored,
          error,
          online: typeof navigator === 'undefined' ? true : navigator.onLine,
        });
        if (connectionUnavailable) {
          const offlineSession = updateStoredSession({
            ...stored,
            offlineRestored: true,
            offlineRestoredAt: Date.now(),
          });
          if (!controller.signal.aborted) setSession(offlineSession);
        } else {
          clearSession();
          if (!controller.signal.aborted) setSession(null);
        }
      } finally {
        if (!controller.signal.aborted) setRestoringCloud(false);
      }
    })();

    return () => controller.abort();
  }, []);

  useEffect(() => {
    const handleCloudSessionExpired = () => {
      clearSession();
      setSession(null);
      setRequestedLandingAuthMode('signin');
      requestedPathRef.current = '/today';
      navigate('/', { replace: true });
    };
    window.addEventListener('florivow:cloud-session-expired', handleCloudSessionExpired);
    return () => window.removeEventListener('florivow:cloud-session-expired', handleCloudSessionExpired);
  }, [navigate]);

  useEffect(() => {
    if (restoringCloud || session) return;
    if (AUTHENTICATED_PATHS.has(location.pathname)) requestedPathRef.current = location.pathname;
    if (location.pathname !== '/') navigate('/', { replace: true });
  }, [location.pathname, navigate, restoringCloud, session]);

  const handleSessionChange = useCallback(nextSession => {
    setSession(nextSession || null);
  }, []);

  const prepareAuthenticatedApp = useCallback(() => {
    loadAuthenticatedApp().catch(() => {});
  }, []);

  const requestLandingAuth = useCallback(mode => {
    setRequestedLandingAuthMode(mode === 'signin' ? 'signin' : 'signup');
  }, []);

  const enterAuthenticatedApp = useCallback(nextSession => {
    const restored = nextSession || getValidSession();
    if (!restored) return;
    setSession(restored);
    window.scrollTo(0, 0);
    const destination = AUTHENTICATED_PATHS.has(requestedPathRef.current) ? requestedPathRef.current : '/today';
    navigate(destination, { replace: true });
  }, [navigate]);

  if (restoringCloud) {
    return <><AppReliabilityNotice/><MotionConfig reducedMotion="user"><AppLoadingFallback label="Restoring your encrypted cloud session." /></MotionConfig></>;
  }

  if (!session) {
    const PublicEntry = isAppSurface || !LandingPage ? AppWelcome : LandingPage;
    return <><AppReliabilityNotice/><MotionConfig reducedMotion="user">
      <Suspense fallback={<AppLoadingFallback label={isAppSurface ? 'Preparing the Florivow app.' : 'Preparing Florivow.'}/> }>
        <PublicEntry
          initialAuthMode={requestedLandingAuthMode}
          onInitialAuthModeConsumed={() => setRequestedLandingAuthMode(null)}
          onEnter={enterAuthenticatedApp}
          onPrepareApp={prepareAuthenticatedApp}
        />
      </Suspense>
    </MotionConfig></>;
  }

  return <><AppReliabilityNotice/><Suspense fallback={<AppLoadingFallback/>}>
    <AuthenticatedApp
      initialSession={session}
      onSessionChange={handleSessionChange}
      onRequestAuth={requestLandingAuth}
    />
  </Suspense></>;
}
