import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  timeout: 30_000,
  use: { baseURL: 'http://localhost:4173', channel: 'chrome' },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    // Close to the Galaxy S25 Ultra: 412 px wide and a very sharp screen.
    { name: 'phone', use: { ...devices['Galaxy S24'], channel: 'chrome' } },
  ],
  webServer: {
    command: 'npm run preview',
    url: 'http://localhost:4173',
    reuseExistingServer: true,
  },
})
