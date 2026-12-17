import { defineConfig } from '@playwright/test'

// One command for every browser test: `npm run test:e2e`. It starts, and stops, everything it needs:
// the API on :8001 (APP_ENV=test, dedicated *_test database, seeded by tests/browser-fixture.php), Vite on :5174,
// and two local mocks (SMS :9100, SMTP :2525). No real SMS or email can leave the machine.
// e2e/live/ needs RabbitMQ and a worker: it runs only with E2E_LIVE=1 (see e2e/README.md).
export default defineConfig({
  testDir: './e2e', workers: 1, retries: 0, timeout: 60_000,
  testIgnore: process.env.E2E_LIVE ? [] : ['**/live/**'],
  use: { baseURL: 'http://localhost:5174', headless: true, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  webServer: [
    { command: 'node e2e/server.mjs backend', url: 'http://127.0.0.1:8001/api/v1/auth/me', reuseExistingServer: false, timeout: 60_000 },
    { command: 'node e2e/server.mjs frontend', url: 'http://localhost:5174', reuseExistingServer: false, timeout: 30_000 },
    { command: 'php -S 127.0.0.1:9100 ../backend/dev/sms-mock.php', url: 'http://127.0.0.1:9100/', reuseExistingServer: true, timeout: 15_000 },
    { command: 'node ../backend/dev/smtp-mock.mjs 2525', port: 2525, reuseExistingServer: true, timeout: 15_000 },
  ],
})
