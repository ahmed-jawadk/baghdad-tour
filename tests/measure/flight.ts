/**
 * Measures a first visit and a flight over the city in real Chrome: npm run measure -- [laptop | webgl | phone] [strong]
 *
 * It needs a production build and `npm run preview` in another window. Close other programs that use the graphics card.
 */
import { chromium, type CDPSession, type Page } from '@playwright/test'
import type { CityNumbers, CityView } from '../../src/engine/city/city-view.ts'
import type { StartingPlace } from '../../src/shared/world.ts'
import { slowServer } from './slow-server.ts'

const DEVICES = {
  laptop: { query: 'measure', width: 1920, height: 1080, scale: 1, mobile: false, slower: 1 },
  webgl: {
    query: 'measure&renderer=webgl',
    width: 1920,
    height: 1080,
    scale: 1,
    mobile: false,
    slower: 1,
  },
  /** The size and settings of a phone, with a processor that is four times slower than this computer. */
  phone: { query: 'measure', width: 412, height: 915, scale: 3, mobile: true, slower: 4 },
} as const
/** The flight crosses the river, the densest districts and open land, and ends where it began. */
const ROUTE = ['mutanabbi', 'kadhimiya', 'qahira', 'sadr', 'shaheed', 'abu-nuwas', 'tahrir']
const MEGABIT = 1_000_000

declare global {
  interface Window {
    city: CityView
    numbers: CityNumbers[]
  }
}

const name = (process.argv[2] ?? 'laptop') as keyof typeof DEVICES
const device = DEVICES[name]
if (!device) throw new Error(`Use one of: ${Object.keys(DEVICES).join(', ')}`)
const base = process.env['MEASURE_URL'] ?? 'http://localhost:4173'

async function memory(page: Page, session: CDPSession): Promise<string> {
  await session.send('HeapProfiler.collectGarbage')
  const { usedSize } = (await session.send('Runtime.getHeapUsage')) as { usedSize: number }
  return `${(usedSize / 1e6).toFixed(0)} MB, ${await page.evaluate(() => window.numbers.at(-1)?.tiles)} tiles`
}

const browser = await chromium.launch({
  channel: 'chrome',
  args: [
    ...['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--enable-gpu'],
    // Laptops often have two graphics chips. Chrome takes the weaker one unless it is told otherwise.
    ...(process.argv.includes('strong')
      ? ['--use-angle=d3d11', '--force_high_performance_gpu']
      : []),
  ],
})
const context = await browser.newContext({
  viewport: { width: device.width, height: device.height },
  deviceScaleFactor: device.scale,
  isMobile: device.mobile,
  hasTouch: device.mobile,
})
const page = await context.newPage()
const session = await context.newCDPSession(page)
await session.send('Emulation.setCPUThrottlingRate', { rate: device.slower })
const server = await slowServer(base, 20 * MEGABIT, 40)

const start = Date.now()
const since = (): string =>
  `${((Date.now() - start) / 1000).toFixed(1)} s, ${(server.bytes() / 1e6).toFixed(1)} MB`
await page.goto(`${server.url}/?${device.query}`)
await page.getByTestId('here').waitFor()
console.log(`${name}: first picture after ${since()}`)
await page.evaluate(() => {
  window.numbers = []
  window.city.events.on('numbers', (value) => window.numbers.push(value))
})
await page.locator('main[data-arrived=true]').waitFor({ timeout: 40_000 })
console.log(`first flight finished and everything loaded after ${since()}`)
await page.waitForTimeout(2500)
const before = await memory(page, session)

server.limit = Infinity
const places = (await page.evaluate(async () => {
  const manifest = (await (await fetch('world/manifest.json')).json()) as { build: string }
  return (await fetch(`world/${manifest.build}/places.json`)).json()
})) as StartingPlace[]
await page.evaluate(() => (window.numbers = []))
for (const id of ROUTE) {
  const place = places.find((p) => p.id === id)
  if (!place) throw new Error(`No starting place ${id}`)
  await page.evaluate((to) => window.city.flyTo(to), place)
  await page.waitForTimeout(5600)
}
const numbers = await page.evaluate(() => window.numbers)
const sorted = numbers.map((n) => n.framesPerSecond).sort((a, b) => a - b)
const at = (share: number): number => sorted[Math.floor(sorted.length * share)] ?? 0
const most = (value: (n: CityNumbers) => number): number => Math.max(...numbers.map(value))
console.log(
  [
    `flight over ${ROUTE.length} places with ${numbers[0]?.renderer}:`,
    `  FPS: middle ${at(0.5)}, slowest tenth ${at(0.1)}, worst ${at(0)}. Longest frame ${most((n) => n.slowestFrame)} ms`,
    `  draw calls: up to ${most((n) => n.drawCalls)}, triangles up to ${(most((n) => n.triangles) / 1e6).toFixed(1)} million`,
    `  sharpness: ${Math.min(...numbers.map((n) => n.sharpness)).toFixed(1)} to ${most((n) => n.sharpness).toFixed(1)}, detail: ${Math.min(...numbers.map((n) => n.detail)).toFixed(1)} to ${most((n) => n.detail).toFixed(1)}`,
    `  downloaded in total: ${(server.bytes() / 1e6).toFixed(1)} MB`,
    `  memory at Tahrir before: ${before}. After: ${await memory(page, session)}`,
  ].join('\n'),
)
await browser.close()
server.close()
