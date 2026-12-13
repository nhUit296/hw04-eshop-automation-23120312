import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const STUDENT_ID = '23120312';
const DEFAULT_BROWSERS = ['chromium', 'firefox', 'webkit'];

const ENDPOINTS = {
  backend: 'http://localhost:3000/api/products',
  web: 'http://localhost:5173',
  admin: 'http://localhost:5174',
};

function parseArgs(argv) {
  const opts = {
    checkServers: false,
    consolidated: false,
    features: null,
    browsers: [...DEFAULT_BROWSERS],
    reseedEach: true,
  };

  for (const arg of argv) {
    if (arg === '--check-servers') {
      opts.checkServers = true;
    } else if (arg === '--consolidated') {
      opts.consolidated = true;
    } else if (arg === '--no-reseed') {
      opts.reseedEach = false;
    } else if (arg.startsWith('--features=')) {
      opts.features = arg
        .slice('--features='.length)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (arg.startsWith('--browsers=')) {
      opts.browsers = arg
        .slice('--browsers='.length)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }
  return opts;
}

function seedDatabase() {
  console.log('[seed] Seeding SQLite database via backend/database.js...');
  execFileSync(process.execPath, [path.join(ROOT_DIR, 'backend', 'database.js')], {
    cwd: ROOT_DIR,
    stdio: 'inherit',
  });
}

function spawnNodeService(name, scriptPath, args, cwd) {
  const child = spawn(process.execPath, [scriptPath, ...args], {
    cwd,
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true,
  });

  child.stdout.on('data', (chunk) => {
    const text = chunk.toString().trim();
    if (text) console.log(`[${name}] ${text}`);
  });
  child.stderr.on('data', (chunk) => {
    const text = chunk.toString().trim();
    if (text) console.error(`[${name}:err] ${text}`);
  });

  return child;
}

function stopProcessTree(child, name) {
  if (!child || child.exitCode !== null || child.killed) {
    return;
  }
  try {
    if (process.platform === 'win32') {
      execFileSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], {
        stdio: 'ignore',
      });
    } else {
      child.kill('SIGTERM');
    }
    console.log(`[stop] Stopped ${name} (PID ${child.pid})`);
  } catch {
    // Process may already have exited.
  }
}

async function waitForHttp200(name, url, { timeoutMs = 45_000, expectJsonArray = false } = {}) {
  const deadline = Date.now() + timeoutMs;
  let lastError = null;

  while (Date.now() < deadline) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(2000) });
      if (res.status === 200) {
        if (expectJsonArray) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            return res.status;
          }
          lastError = new Error(`Expected non-empty JSON array from ${url}`);
        } else {
          return res.status;
        }
      } else {
        lastError = new Error(`HTTP ${res.status} from ${url}`);
      }
    } catch (err) {
      lastError = err;
    }
    await new Promise((resolve) => setTimeout(resolve, 350));
  }

  throw new Error(`Timed out waiting for ${name} at ${url}: ${lastError?.message || 'unknown error'}`);
}

function startBackend() {
  return spawnNodeService(
    'backend',
    path.join(ROOT_DIR, 'backend', 'server.js'),
    [],
    path.join(ROOT_DIR, 'backend')
  );
}

function startFrontendWeb() {
  const viteBin = path.join(ROOT_DIR, 'frontend-web', 'node_modules', 'vite', 'bin', 'vite.js');
  return spawnNodeService(
    'frontend-web',
    viteBin,
    ['--port', '5173', '--strictPort'],
    path.join(ROOT_DIR, 'frontend-web')
  );
}

function startFrontendAdmin() {
  const viteBin = path.join(ROOT_DIR, 'frontend-admin', 'node_modules', 'vite', 'bin', 'vite.js');
  return spawnNodeService(
    'frontend-admin',
    viteBin,
    ['--port', '5174', '--strictPort'],
    path.join(ROOT_DIR, 'frontend-admin')
  );
}

function discoverSpecs(featureFilter) {
  const testsDir = path.join(ROOT_DIR, 'tests');
  if (!fs.existsSync(testsDir)) return [];

  const allSpecs = fs
    .readdirSync(testsDir)
    .filter((file) => /\.spec\.(js|ts|mjs|cjs)$/i.test(file))
    .sort()
    .map((file) => ({
      feature: file.replace(/\.spec\.(js|ts|mjs|cjs)$/i, ''),
      specPath: `tests/${file}`,
    }));

  if (!featureFilter || featureFilter.length === 0) {
    return allSpecs;
  }

  return allSpecs.filter((item) =>
    featureFilter.some((f) => item.feature.toLowerCase().includes(f.toLowerCase()))
  );
}

function runPlaywrightSingle({ feature, specPath, browser }) {
  const runTimestamp = new Date().toISOString();
  const safeTimestamp = runTimestamp.replace(/:/g, '-');
  const reportDir = path.join('reports', `${feature}-${browser}-${safeTimestamp}`);
  const reportTitle = `Run by: ${STUDENT_ID} | ${runTimestamp} | ${feature} | ${browser}`;
  const pwCli = path.join(ROOT_DIR, 'node_modules', '@playwright', 'test', 'cli.js');

  console.log(`\n[matrix] Running ${feature} on ${browser} -> ${reportDir}`);

  return new Promise((resolve) => {
    const child = spawn(
      process.execPath,
      [pwCli, 'test', specPath, `--project=${browser}`],
      {
        cwd: ROOT_DIR,
        stdio: 'inherit',
        env: {
          ...process.env,
          SKIP_WEBSERVER: '1',
          FEATURE: feature,
          BROWSER: browser,
          RUN_TIMESTAMP: runTimestamp,
          REPORT_DIR: reportDir,
          PLAYWRIGHT_HTML_OUTPUT_DIR: reportDir,
          PLAYWRIGHT_HTML_TITLE: reportTitle,
        },
      }
    );

    child.on('close', (code) => {
      resolve({
        feature,
        browser,
        reportDir,
        runTimestamp,
        exitCode: code ?? 1,
      });
    });
  });
}

function runPlaywrightConsolidated(specs, browsers) {
  const runTimestamp = new Date().toISOString();
  const safeTimestamp = runTimestamp.replace(/:/g, '-');
  const reportDir = path.join('reports', `consolidated-3browsers-${safeTimestamp}`);
  const reportTitle = `Run by: ${STUDENT_ID} | ${runTimestamp} | consolidated-3browsers`;
  const pwCli = path.join(ROOT_DIR, 'node_modules', '@playwright', 'test', 'cli.js');
  const specArgs = specs.map((s) => s.specPath);
  const projectArgs = browsers.map((b) => `--project=${b}`);

  console.log(`\n[consolidated] Running ${specArgs.length} specs x ${browsers.length} browsers -> ${reportDir}`);

  return new Promise((resolve) => {
    const child = spawn(
      process.execPath,
      [pwCli, 'test', ...specArgs, ...projectArgs],
      {
        cwd: ROOT_DIR,
        stdio: 'inherit',
        env: {
          ...process.env,
          SKIP_WEBSERVER: '1',
          RUN_TIMESTAMP: runTimestamp,
          REPORT_DIR: reportDir,
          PLAYWRIGHT_HTML_OUTPUT_DIR: reportDir,
          PLAYWRIGHT_HTML_TITLE: reportTitle,
        },
      }
    );

    child.on('close', (code) => {
      resolve({
        reportDir,
        runTimestamp,
        exitCode: code ?? 1,
      });
    });
  });
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));

  let backendProc = null;
  let webProc = null;
  let adminProc = null;

  const cleanup = () => {
    stopProcessTree(adminProc, 'frontend-admin');
    stopProcessTree(webProc, 'frontend-web');
    stopProcessTree(backendProc, 'backend');
  };

  process.on('SIGINT', () => {
    cleanup();
    process.exit(130);
  });
  process.on('SIGTERM', () => {
    cleanup();
    process.exit(143);
  });

  try {
    seedDatabase();

    backendProc = startBackend();
    webProc = startFrontendWeb();
    adminProc = startFrontendAdmin();

    const [backendStatus, webStatus, adminStatus] = await Promise.all([
      waitForHttp200('backend', ENDPOINTS.backend, { expectJsonArray: true }),
      waitForHttp200('frontend-web', ENDPOINTS.web),
      waitForHttp200('frontend-admin', ENDPOINTS.admin),
    ]);

    console.log(
      `[ready] backend=${backendStatus} (${ENDPOINTS.backend}), frontend-web=${webStatus} (${ENDPOINTS.web}), frontend-admin=${adminStatus} (${ENDPOINTS.admin})`
    );

    if (opts.checkServers) {
      console.log('[check-servers] All 3 servers started and responded HTTP 200.');
      return;
    }

    const specs = discoverSpecs(opts.features);
    if (specs.length === 0) {
      console.log('[matrix] No matching *.spec.js files found in tests/. Nothing to run.');
      return;
    }

    if (opts.consolidated) {
      const result = await runPlaywrightConsolidated(specs, opts.browsers);
      console.log(`\n=== Consolidated Summary ===`);
      console.log(`- consolidated-3browsers | exit=${result.exitCode} | ${result.reportDir}`);
      if (result.exitCode !== 0) {
        process.exitCode = 1;
      }
      return;
    }

    const results = [];
    for (let i = 0; i < specs.length; i += 1) {
      const spec = specs[i];
      for (let j = 0; j < opts.browsers.length; j += 1) {
        const browser = opts.browsers[j];
        const isFirstRun = i === 0 && j === 0;
        if (opts.reseedEach && !isFirstRun) {
          stopProcessTree(backendProc, 'backend');
          seedDatabase();
          backendProc = startBackend();
          await waitForHttp200('backend', ENDPOINTS.backend, { expectJsonArray: true });
        }
        const result = await runPlaywrightSingle({
          feature: spec.feature,
          specPath: spec.specPath,
          browser,
        });
        results.push(result);
      }
    }

    console.log('\n=== Matrix Summary ===');
    for (const r of results) {
      const status = r.exitCode === 0 ? 'PASS' : `FAIL(exit=${r.exitCode})`;
      console.log(`- ${r.feature} | ${r.browser} | ${status} | ${r.reportDir}`);
    }

    const hasFailures = results.some((r) => r.exitCode !== 0);
    if (hasFailures) {
      process.exitCode = 1;
    }
  } finally {
    cleanup();
  }
}

main().catch((err) => {
  console.error('[fatal]', err);
  process.exit(1);
});
