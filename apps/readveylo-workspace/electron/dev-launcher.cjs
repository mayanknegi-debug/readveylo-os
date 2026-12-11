const { spawn } = require('node:child_process');
const http = require('node:http');
const path = require('node:path');

const DEV_URL = 'http://127.0.0.1:1420/';

function isServerReady() {
  return new Promise((resolve) => {
    const req = http.get(DEV_URL, (res) => {
      res.resume();
      resolve(res.statusCode >= 200 && res.statusCode < 500);
    });
    req.on('error', () => resolve(false));
    req.setTimeout(1000, () => {
      req.destroy();
      resolve(false);
    });
  });
}

async function main() {
  const rootDir = path.resolve(__dirname, '..');
  let viteProc = null;
  let viteExitCode = null;
  let viteSpawnErr = null;

  const stopVite = () => {
    if (viteProc && !viteProc.killed) {
      try {
        viteProc.kill();
      } catch {
        // Ignore shutdown errors if child already exited.
      }
    }
  };

  const alreadyRunning = await isServerReady();

  if (!alreadyRunning) {
    const vitePkgPath = require.resolve('vite/package.json');
    const viteCli = path.join(path.dirname(vitePkgPath), 'bin', 'vite.js');

    viteProc = spawn(process.execPath, [viteCli], {
      cwd: rootDir,
      stdio: 'inherit',
      shell: false,
    });

    viteProc.on('error', (err) => {
      viteSpawnErr = err;
    });
    viteProc.on('exit', (code) => {
      viteExitCode = code ?? 1;
    });

    let ready = false;
    for (let i = 0; i < 120; i += 1) {
      if (viteSpawnErr) throw viteSpawnErr;
      if (viteExitCode !== null) {
        throw new Error(`Vite dev server exited prematurely with code ${viteExitCode}.`);
      }
      if (await isServerReady()) {
        ready = true;
        break;
      }
      await new Promise((r) => setTimeout(r, 250));
    }

    if (!ready) {
      stopVite();
      throw new Error(`Timed out waiting for Vite dev server at ${DEV_URL}`);
    }
  }

  const electronBin = require('electron');
  const electronEnv = {
    ...process.env,
    READVEYLO_DEV_URL: DEV_URL,
  };
  delete electronEnv.ELECTRON_RUN_AS_NODE;

  const electronProc = spawn(electronBin, ['.'], {
    cwd: rootDir,
    stdio: 'inherit',
    windowsHide: false,
    shell: false,
    env: electronEnv,
  });

  const handleSignal = () => {
    if (!electronProc.killed) {
      try {
        electronProc.kill();
      } catch {
        // Ignore signal forwarding error.
      }
    }
    stopVite();
    process.exit(0);
  };

  process.on('SIGINT', handleSignal);
  process.on('SIGTERM', handleSignal);

  electronProc.on('error', (err) => {
    console.error(err);
    stopVite();
    process.exit(1);
  });

  electronProc.on('exit', (code) => {
    stopVite();
    process.exit(code ?? 0);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
