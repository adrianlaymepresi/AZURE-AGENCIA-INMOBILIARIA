import { defineConfig, devices } from '@playwright/test';
import path from 'node:path';

const PUERTO_WEBADMIN = process.env.E2E_PUERTO_WEBADMIN ?? '3100';
const PUERTO_BACKEND = process.env.QA_PUERTO_BACKEND ?? '3101';
const URL_WEBADMIN = process.env.E2E_BASE_URL ?? `http://localhost:${PUERTO_WEBADMIN}`;
const RAIZ_BACKEND = path.resolve(__dirname, '..', 'backend');
const enCi = Boolean(process.env.CI);

export default defineConfig({
  testDir: './test/e2e',
  outputDir: './test-results/artefactos',
  globalSetup: './test/soporte/preparacion-global.ts',
  globalTeardown: './test/soporte/limpieza-global.ts',
  fullyParallel: false,
  workers: 1,
  forbidOnly: true,
  retries: enCi ? 1 : 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [
    ['list'],
    ['html', { outputFolder: './test-results/reporte-html', open: 'never' }],
    ['junit', { outputFile: './test-results/junit-webadmin.xml' }],
    ['json', { outputFile: './test-results/resultados-webadmin.json' }],
  ],
  use: {
    baseURL: URL_WEBADMIN,
    headless: true,
    locale: 'es-BO',
    timezoneId: 'America/La_Paz',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } }],
  webServer: [
    {
      command: 'node test/soporte/qa/servidor-backend-qa.cjs',
      cwd: RAIZ_BACKEND,
      url: `http://localhost:${PUERTO_BACKEND}/api/salud`,
      reuseExistingServer: false,
      timeout: 180_000,
      stdout: 'ignore',
      stderr: 'pipe',
      gracefulShutdown: { signal: 'SIGTERM', timeout: 5_000 },
    },
    {
      command: 'node test/soporte/servidor-next-e2e.mjs',
      url: `${URL_WEBADMIN}/login`,
      reuseExistingServer: false,
      timeout: 300_000,
      stdout: 'ignore',
      stderr: 'pipe',
      gracefulShutdown: { signal: 'SIGTERM', timeout: 5_000 },
    },
  ],
});
