const path = require('path');
const { defineConfig, devices } = require('@playwright/test');

const STUDENT_ID = '23120312';

if (!process.env.RUN_TIMESTAMP) {
  process.env.RUN_TIMESTAMP = new Date().toISOString();
}
const runTimestamp = process.env.RUN_TIMESTAMP;
const safeTimestamp = runTimestamp.replace(/:/g, '-');

function getCliArgs(flagName) {
  const values = [];
  for (let i = 0; i < process.argv.length; i += 1) {
    const arg = process.argv[i];
    if (arg.startsWith(`${flagName}=`)) {
      values.push(arg.slice(flagName.length + 1));
    } else if (arg === flagName && i + 1 < process.argv.length) {
      values.push(process.argv[i + 1]);
    }
  }
  return values.join('+');
}

function inferFeatureFromCli() {
  const specArg = process.argv.find((arg) => /\.spec\.(js|ts|mjs|cjs)$/i.test(arg));
  if (!specArg) return '';
  return path.basename(specArg).replace(/\.spec\.(js|ts|mjs|cjs)$/i, '');
}

const featureLabel = process.env.FEATURE || process.env.PW_FEATURE || inferFeatureFromCli();
const browserLabel = process.env.BROWSER || process.env.PW_BROWSER || getCliArgs('--project');
const runLabel = [featureLabel, browserLabel].filter(Boolean).join('-');

const defaultReportDir = runLabel
  ? path.join('reports', `${runLabel}-${safeTimestamp}`)
  : path.join('reports', `run-by-${STUDENT_ID}-${safeTimestamp}`);

const reportOutputDir =
  process.env.PLAYWRIGHT_HTML_OUTPUT_DIR ||
  process.env.REPORT_DIR ||
  defaultReportDir;

const reportTitle =
  process.env.PLAYWRIGHT_HTML_TITLE ||
  `Run by: ${STUDENT_ID} | ${runTimestamp}${runLabel ? ` | ${runLabel}` : ''}`;

const skipWebServer = process.env.SKIP_WEBSERVER === '1';

module.exports = defineConfig({
  testDir: './tests',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  timeout: 30_000,
  expect: {
    timeout: 10_000,
  },
  metadata: {
    'Run by': STUDENT_ID,
    studentId: STUDENT_ID,
    timestamp: runTimestamp,
    ...(featureLabel ? { feature: featureLabel } : {}),
    ...(browserLabel ? { browser: browserLabel } : {}),
  },
  reporter: [
    ['list'],
    [
      'html',
      {
        outputFolder: reportOutputDir,
        open: 'never',
        title: reportTitle,
      },
    ],
  ],
  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:5173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'off',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
  ],
  ...(skipWebServer
    ? {}
    : {
        webServer: [
          {
            command: 'node backend/server.js',
            url: 'http://localhost:3000/api/products',
            reuseExistingServer: true,
            timeout: 60_000,
          },
          {
            command: 'npm --prefix frontend-web run dev -- --port 5173 --strictPort',
            url: 'http://localhost:5173',
            reuseExistingServer: true,
            timeout: 60_000,
          },
          {
            command: 'npm --prefix frontend-admin run dev -- --port 5174 --strictPort',
            url: 'http://localhost:5174',
            reuseExistingServer: true,
            timeout: 60_000,
          },
        ],
      }),
});
