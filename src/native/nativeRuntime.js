import { isNativeRuntime } from '../appMode';

const APP_ROUTES = new Set(['/today', '/garden', '/habits', '/plant', '/harvest', '/fitness', '/progress', '/profile', '/run']);
let initialized = false;

function visibleModalExists() {
  return [...document.querySelectorAll('[role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"]')]
    .some(node => {
      const style = window.getComputedStyle(node);
      return style.display !== 'none' && style.visibility !== 'hidden' && node.getClientRects().length > 0;
    });
}

function requestModalClose() {
  if (!visibleModalExists()) return false;
  const event = new KeyboardEvent('keydown', {
    key: 'Escape',
    code: 'Escape',
    bubbles: true,
    cancelable: true,
  });
  document.dispatchEvent(event);
  window.dispatchEvent(new CustomEvent('florivow:native-back', { detail: { reason: 'modal' } }));
  return true;
}

function navigateFromNative(path, { replace = false } = {}) {
  if (!APP_ROUTES.has(path)) return false;
  const method = replace ? 'replaceState' : 'pushState';
  window.history[method]({}, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
  return true;
}

function routeFromUrl(rawUrl) {
  if (!rawUrl) return null;
  try {
    const url = new URL(rawUrl);
    if (url.protocol === 'florivow:') {
      const pieces = [url.hostname, ...url.pathname.split('/')].filter(Boolean);
      const candidate = `/${pieces[0] || 'today'}`;
      return APP_ROUTES.has(candidate) ? candidate : null;
    }
    const path = url.pathname.replace(/^\/app(?=\/|$)/, '') || '/today';
    return APP_ROUTES.has(path) ? path : null;
  } catch {
    return null;
  }
}

async function afterPaint() {
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
}

export async function initializeFlorivowNativeRuntime() {
  if (initialized || !isNativeRuntime()) return false;
  initialized = true;
  document.documentElement.classList.add('florivow-native-runtime');
  document.body.classList.add('florivow-native-runtime');

  try {
    const [appModule, coreModule, splashModule] = await Promise.all([
      import('@capacitor/app'),
      import('@capacitor/core'),
      import('@capacitor/splash-screen'),
    ]);
    const { App } = appModule;
    const { SystemBars, SystemBarsStyle } = coreModule;
    const { SplashScreen } = splashModule;

    await SystemBars.setStyle({ style: SystemBarsStyle.Light }).catch(() => {});

    await App.addListener('backButton', async ({ canGoBack }) => {
      if (requestModalClose()) return;

      const currentPath = window.location.pathname;
      if (canGoBack && currentPath !== '/today' && currentPath !== '/') {
        window.history.back();
        return;
      }
      if (APP_ROUTES.has(currentPath) && currentPath !== '/today') {
        navigateFromNative('/today', { replace: true });
        return;
      }
      await App.minimizeApp().catch(() => App.exitApp().catch(() => {}));
    });

    await App.addListener('appUrlOpen', ({ url }) => {
      const route = routeFromUrl(url);
      if (route) navigateFromNative(route);
    });

    await App.addListener('resume', () => {
      document.documentElement.dataset.florivowAppState = 'active';
      window.dispatchEvent(new CustomEvent('florivow:native-resume'));
    });

    await App.addListener('pause', () => {
      document.documentElement.dataset.florivowAppState = 'background';
      window.dispatchEvent(new CustomEvent('florivow:native-pause'));
    });

    const launch = await App.getLaunchUrl().catch(() => null);
    const launchRoute = routeFromUrl(launch?.url);
    if (launchRoute && window.location.pathname === '/') navigateFromNative(launchRoute, { replace: true });

    await afterPaint();
    await SplashScreen.hide({ fadeOutDuration: 220 }).catch(() => {});
    window.dispatchEvent(new CustomEvent('florivow:native-ready'));
    return true;
  } catch (error) {
    console.warn('Florivow native shell could not fully initialize.', error);
    window.dispatchEvent(new CustomEvent('florivow:native-error', { detail: { message: error?.message || 'native-init-failed' } }));
    return false;
  }
}
