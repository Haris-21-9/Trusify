import net from 'node:net';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const BACKEND_DIR = path.join(ROOT_DIR, 'backend');
const rawTarget = process.argv[2] || '.';
const isBackendOnly = rawTarget === '--backend-only';
const frontendDir = path.resolve(process.cwd(), isBackendOnly ? '.' : rawTarget);

const BACKEND_PORT = Number(process.env.PORT || 5000);
const isWindows = process.platform === 'win32';
const npmCmd = isWindows ? 'npm.cmd' : 'npm';

const checkPortOpen = (port, host = '127.0.0.1') =>
  new Promise((resolve) => {
    const socket = net.createConnection({ port, host });
    const done = (result) => {
      socket.removeAllListeners();
      socket.destroy();
      resolve(result);
    };
    socket.setTimeout(800);
    socket.once('connect', () => done(true));
    socket.once('timeout', () => done(false));
    socket.once('error', () => done(false));
  });

const isBackendHealthy = async () => {
  const portOpen =
    (await checkPortOpen(BACKEND_PORT, '127.0.0.1')) ||
    (await checkPortOpen(BACKEND_PORT, '::1'));
  if (!portOpen) return false;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1200);
    const res = await fetch(`http://127.0.0.1:${BACKEND_PORT}/api/health`, {
      signal: controller.signal,
    });
    clearTimeout(timer);
    return res.ok;
  } catch {
    return false;
  }
};

const waitForBackendReady = async (timeoutMs = 15000) => {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await isBackendHealthy()) return true;
    await new Promise((r) => setTimeout(r, 250));
  }
  return false;
};

const pipePrefixed = (stream, prefix) => {
  if (!stream) return;
  let buffer = '';
  stream.on('data', (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? '';
    for (const line of lines) {
      if (line.length > 0) {
        process.stdout.write(`${prefix} ${line}\n`);
      }
    }
  });
  stream.on('end', () => {
    if (buffer.length > 0) {
      process.stdout.write(`${prefix} ${buffer}\n`);
    }
  });
};

const spawnNpm = (args, cwd, label) => {
  const child = isWindows
    ? spawn('cmd.exe', ['/d', '/s', '/c', `npm ${args.join(' ')}`], {
        cwd,
        env: { ...process.env, TRUSIFY_MANAGED_DEV: '1' },
        stdio: ['inherit', 'pipe', 'pipe'],
      })
    : spawn(npmCmd, args, {
        cwd,
        env: { ...process.env, TRUSIFY_MANAGED_DEV: '1' },
        stdio: ['inherit', 'pipe', 'pipe'],
      });
  pipePrefixed(child.stdout, `[${label}]`);
  pipePrefixed(child.stderr, `[${label}]`);
  return child;
};

const main = async () => {
  const children = [];
  let shuttingDown = false;

  const shutdown = (exitCode = 0) => {
    shuttingDown = true;
    for (const child of children) {
      if (child && child.pid && !child.killed) {
        try {
          if (isWindows) {
            spawn('taskkill', ['/pid', String(child.pid), '/t', '/f'], {
              stdio: 'ignore',
            });
          } else {
            child.kill('SIGINT');
          }
        } catch {
          // Ignore kill errors
        }
      }
    }
    process.exit(exitCode);
  };

  const launchManagedBackend = () => {
    const proc = spawnNpm(['run', 'dev'], BACKEND_DIR, 'BACKEND');
    children.push(proc);
    if (!isBackendOnly) {
      proc.on('exit', (code) => {
        if (!shuttingDown && code && code !== 0) {
          process.stderr.write(
            `[BACKEND] Exited with code ${code}. Auto-restarting backend in 1.5s...\n`
          );
          setTimeout(() => {
            if (!shuttingDown) launchManagedBackend();
          }, 1500);
        }
      });
    }
    return proc;
  };

  const backendAlreadyUp = await isBackendHealthy();

  if (backendAlreadyUp) {
    process.stdout.write(
      `[BACKEND] Active server detected on http://localhost:${BACKEND_PORT} — reusing existing process.\n`
    );
  } else {
    process.stdout.write(
      `[BACKEND] Starting Trusify API server in ${BACKEND_DIR}...\n`
    );
    launchManagedBackend();
  }

  if (isBackendOnly) {
    if (backendAlreadyUp) {
      return;
    }
    const backendProc = children[0];
    process.on('SIGINT', () => shutdown(0));
    process.on('SIGTERM', () => shutdown(0));
    backendProc?.on('exit', (code) => shutdown(code ?? 0));
    return;
  }

  if (!backendAlreadyUp) {
    await waitForBackendReady(15000);
  }

  const frontendName = path.basename(frontendDir).toUpperCase();
  process.stdout.write(
    `[${frontendName}] Starting Vite frontend in ${frontendDir}...\n`
  );
  const frontendProc = spawnNpm(['run', 'dev:only'], frontendDir, frontendName);
  children.push(frontendProc);

  process.on('SIGINT', () => shutdown(0));
  process.on('SIGTERM', () => shutdown(0));

  frontendProc.on('exit', (code) => {
    shutdown(code ?? 0);
  });
};

main().catch((err) => {
  console.error('[DEV RUNNER ERROR]', err);
  process.exit(1);
});
