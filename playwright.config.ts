import { defineConfig, devices } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  // All windows share one graphics card.
  workers: 4,
  timeout: 30_000,
  use: {
    baseURL: 'http://localhost:4173',
    channel: 'chrome',
    // Without a visible window, Chrome only uses the graphics card when it is told to.
    launchOptions: {
      args: [
        '--enable-unsafe-webgpu',
        '--ignore-gpu-blocklist',
        '--enable-gpu',
        '--force_high_performance_gpu',
      ],
    },
    // The first flight takes seconds in every test, and flying has its own test.
    contextOptions: { reducedMotion: 'reduce' },
  },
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
