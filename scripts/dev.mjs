import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { fileURLToPath } from 'node:url';

const projectRoot = fileURLToPath(new URL('../', import.meta.url));
const serverEntry = fileURLToPath(new URL('../server/index.mjs', import.meta.url));
const viteEntry = fileURLToPath(new URL('../node_modules/vite/bin/vite.js', import.meta.url));
const preferredApiPort = Number.parseInt(process.env.PORT || '8787', 10) || 8787;
const forwardedViteArgs = process.argv.slice(2);

function portIsAvailable(port, host = '127.0.0.1') {
  return new Promise(resolve => {
    const probe = createServer();
    probe.unref();
    probe.once('error', () => resolve(false));
    probe.listen({ port, host }, () => probe.close(() => resolve(true)));
  });
}

async function isFlorivowApi(port) {
  try {
    const response = await fetch(`http://127.0.0.1:${port}/api/health`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(900),
    });
    if (!response.ok) return false;
    const payload = await response.json();
    return payload?.service === 'florivow-api' && payload?.status === 'ok';
  } catch {
    return false;
  }
}

async function resolveApiPort() {
  if (await portIsAvailable(preferredApiPort)) {
    return { port: preferredApiPort, startApi: true };
  }

  if (await isFlorivowApi(preferredApiPort)) {
    console.log(`Florivow API already running on port ${preferredApiPort}; reusing it.`);
    return { port: preferredApiPort, startApi: false };
  }

  for (let port = preferredApiPort + 1; port <= preferredApiPort + 12; port += 1) {
    if (await portIsAvailable(port)) {
      console.warn(`Port ${preferredApiPort} is busy. Starting Florivow API on ${port} instead.`);
      return { port, startApi: true };
    }
  }

  throw new Error(`No free API port was found between ${preferredApiPort} and ${preferredApiPort + 12}.`);
}

const { port: apiPort, startApi } = await resolveApiPort();
const processSpecs = [
  ...(startApi ? [{
    name: 'API',
    entry: serverEntry,
    args: [],
    env: { ...process.env, PORT: String(apiPort) },
  }] : []),
  {
    name: 'Vite',
    entry: viteEntry,
    args: forwardedViteArgs,
    env: { ...process.env, FLORIVOW_API_PORT: String(apiPort) },
  },
];

const children = processSpecs.map(({ name, entry, args, env }) => {
  const child = spawn(process.execPath, [entry, ...args], {
    cwd: projectRoot,
    stdio: 'inherit',
    env,
    windowsHide: false,
  });

  child.__florivowName = name;
  return child;
});

let closing = false;

function stopChild(child) {
  if (!child || child.killed || !child.pid) return;

  if (process.platform === 'win32') {
    // taskkill.exe is a real executable, so it avoids the Windows .cmd/.bat
    // spawn EINVAL restriction and also closes Vite's child processes.
    const killer = spawn('taskkill.exe', ['/pid', String(child.pid), '/t', '/f'], {
      stdio: 'ignore',
      windowsHide: true,
    });
    killer.on('error', () => {
      try {
        child.kill();
      } catch {
        // The process may already have exited.
      }
    });
    return;
  }

  child.kill('SIGTERM');
}

function shutdown(code = 0) {
  if (closing) return;
  closing = true;
  children.forEach(stopChild);
  const exitTimer = setTimeout(() => process.exit(code), 250);
  exitTimer.unref();
}

children.forEach(child => {
  child.on('exit', (code, signal) => {
    if (closing) return;
    if (code && code !== 0) {
      console.error(`${child.__florivowName} exited with code ${code}.`);
      shutdown(code);
      return;
    }
    if (signal) {
      console.error(`${child.__florivowName} stopped with signal ${signal}.`);
      shutdown(1);
    }
  });

  child.on('error', error => {
    console.error(`Could not start ${child.__florivowName}:`, error);
    shutdown(1);
  });
});

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
process.on('SIGHUP', () => shutdown(0));
