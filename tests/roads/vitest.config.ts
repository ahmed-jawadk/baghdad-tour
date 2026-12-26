import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

const root = fileURLToPath(new URL('../..', import.meta.url))

export default defineConfig({
  root,
  resolve: { alias: { '@': `${root}src` } },
  // The report lists places, so it must not be hidden.
  test: {
    include: ['tests/roads/**/*.test.ts'],
    testTimeout: 600_000,
    disableConsoleIntercept: true,
  },
})
