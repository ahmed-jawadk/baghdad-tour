import { createReadStream } from 'node:fs'
import { resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import basicSsl from '@vitejs/plugin-basic-ssl'
import vue from '@vitejs/plugin-vue'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

const world = fileURLToPath(new URL('./public/world', import.meta.url))

/**
 * Reads the generated city straight from disk while you develop.
 * Vite only serves public files that it watches, and watching 10,000 of them keeps the processor busy for nothing.
 * Without this, the city would be missing after every `npm run data` until you restart the server.
 */
const cityFiles = (): Plugin => ({
  name: 'city-files',
  configureServer({ middlewares }) {
    middlewares.use('/world', (request, response) => {
      const { pathname } = new URL(request.url ?? '/', 'http://localhost')
      const file = resolve(world, `.${pathname}`)
      const missing = (): void => {
        response.statusCode = 404
        response.end()
      }
      if (!file.startsWith(world + sep)) {
        missing()
        return
      }
      response.setHeader(
        'Content-Type',
        file.endsWith('.json') ? 'application/json' : 'application/octet-stream',
      )
      response.setHeader('Cache-Control', 'no-cache')
      createReadStream(file).on('error', missing).pipe(response)
    })
  },
})

export default defineConfig(({ mode }) => ({
  // Browsers only allow WebGPU on secure pages, so a phone in the same network needs https.
  plugins: [vue(), tailwindcss(), cityFiles(), mode === 'phone' && basicSsl()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  worker: { format: 'es' },
  server: { watch: { ignored: ['**/public/world/**', '**/dist/**', '**/data/sources/**'] } },
  // Three.js alone is larger than the default limit. It is only loaded with the 3D view.
  build: { chunkSizeWarningLimit: 1200 },
  test: { include: ['tests/unit/**/*.test.ts'] },
}))
