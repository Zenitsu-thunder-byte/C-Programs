import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8');

test('release 1.66.1 locks a Capacitor 8 Android application identity and isolated webDir', async () => {
  const pkg = JSON.parse(await read('package.json'));
  const config = JSON.parse(await read('capacitor.config.json'));
  assert.match(pkg.version, /^1\.66\./);
  assert.equal(pkg.dependencies['@capacitor/core'], '8.5.0');
  assert.equal(pkg.dependencies['@capacitor/android'], '8.5.0');
  assert.equal(pkg.dependencies['@capacitor/app'], '8.1.1');
  assert.equal(pkg.dependencies['@capacitor/splash-screen'], '8.0.2');
  assert.equal(pkg.devDependencies['@capacitor/cli'], '8.5.0');
  assert.equal(config.appId, 'com.florivow.app');
  assert.equal(config.appName, 'Florivow');
  assert.equal(config.webDir, 'dist-app');
  assert.equal(config.android.allowMixedContent, false);
  assert.equal(config.plugins.SplashScreen.launchAutoHide, false);
  assert.equal(config.plugins.SystemBars.insetsHandling, 'css');
});

test('native build excludes the marketing surface and uses app-only public assets', async () => {
  const [vite, app] = await Promise.all([read('vite.config.js'), read('src/App.jsx')]);
  assert.match(vite, /publicDir:\s*appBuild\s*\?\s*['"]public-app['"]\s*:\s*['"]public['"]/);
  assert.match(vite, /outDir:\s*appBuild\s*\?\s*['"]dist-app['"]\s*:\s*['"]dist['"]/);
  assert.match(app, /IS_NATIVE_APP_BUILD\s*\?\s*null\s*:\s*\(\)\s*=>\s*import\(['"]\.\/components\/LandingPage['"]\)/);
  assert.equal(existsSync(new URL('../public-app/sw.js', import.meta.url)), false);
  assert.equal(existsSync(new URL('../public-app/manifest.webmanifest', import.meta.url)), true);
});

test('native runtime owns Android back, lifecycle, deep links, splash and system bars', async () => {
  const [runtime, main] = await Promise.all([read('src/native/nativeRuntime.js'), read('src/main.jsx')]);
  assert.match(runtime, /addListener\(['"]backButton['"]/);
  assert.match(runtime, /requestModalClose/);
  assert.match(runtime, /App\.minimizeApp/);
  assert.match(runtime, /addListener\(['"]appUrlOpen['"]/);
  assert.match(runtime, /getLaunchUrl/);
  assert.match(runtime, /addListener\(['"]resume['"]/);
  assert.match(runtime, /addListener\(['"]pause['"]/);
  assert.match(runtime, /SystemBars\.setStyle/);
  assert.match(runtime, /SplashScreen\.hide/);
  assert.match(main, /initializeFlorivowNativeRuntime\(\)/);
  assert.match(main, /else if \(!nativeBuild\)\s*\{\s*registerFlorivowServiceWorker\(\)/);
});

test('native safe-area layer protects app welcome, auth, mobile dock and one-screen Garden', async () => {
  const css = await read('src/styles/native-shell.css');
  assert.match(css, /--safe-area-inset-top/);
  assert.match(css, /--florivow-safe-bottom/);
  assert.match(css, /\.florivow-app-entry/);
  assert.match(css, /\.lumora-auth-overlay/);
  assert.match(css, /\.mobile-dock/);
  assert.match(css, /garden-one-screen-active/);
  assert.match(css, /\.garden-window/);
});

test('Android bootstrap is Windows-safe, idempotent and patches Florivow deep links', async () => {
  const [bootstrap, gradle] = await Promise.all([
    read('scripts/android-bootstrap.mjs'),
    read('scripts/android-gradle.mjs'),
  ]);
  assert.match(bootstrap, /cap.*add.*android|\['add', 'android'\]/s);
  assert.match(bootstrap, /\['sync', 'android'\]/);
  assert.match(bootstrap, /custom_url_scheme/);
  assert.match(bootstrap, />florivow<\/string>/);
  assert.match(bootstrap, /targetSdkVersion/);
  assert.match(gradle, /gradlew\.bat/);
  assert.match(gradle, /bundleRelease/);
});

test('release candidate has native asset sources and a production API safety gate', async () => {
  const [releaseCheck, envExample] = await Promise.all([
    read('scripts/native-release-check.mjs'),
    read('.env.app.local.example'),
  ]);
  assert.equal(existsSync(new URL('../assets/logo.svg', import.meta.url)), true);
  assert.equal(existsSync(new URL('../docs/ANDROID-RELEASE-CANDIDATE.md', import.meta.url)), true);
  assert.match(envExample, /VITE_API_BASE_URL=https:\/\//);
  assert.match(releaseCheck, /requiredUrls/);
  assert.match(releaseCheck, /must use HTTPS in \.env\.app\.local/);
  assert.match(releaseCheck, /localhost\|127\\\.0\\\.0\\\.1/);
  assert.match(releaseCheck, /targetSdkVersion/);
});
