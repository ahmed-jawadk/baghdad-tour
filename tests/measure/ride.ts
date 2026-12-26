/**
 * Measures the way from an empty cache to the motorcycle, and a ride: npm run measure:ride -- [laptop | webgl | phone] [strong]
 *
 * It needs a production build and `npm run preview` in another window. Close other programs that use the graphics card.
 */
import { DEVICES, openChrome, type DeviceName } from './devices.ts'
import { slowServer } from './slow-server.ts'

const name = (process.argv[2] ?? 'laptop') as DeviceName
if (!DEVICES[name]) throw new Error(`Use one of: ${Object.keys(DEVICES).join(', ')}`)
const { browser, page } = await openChrome(name, process.argv.includes('strong'))
const server = await slowServer(
  process.env['MEASURE_URL'] ?? 'http://localhost:4173',
  20_000_000,
  40,
)

const start = Date.now()
const since = (): string =>
  `${((Date.now() - start) / 1000).toFixed(1)} s, ${(server.bytes() / 1e6).toFixed(1)} MB`
await page.goto(`${server.url}/?${DEVICES[name].query}`)
await page.getByTestId('ride').click({ timeout: 40_000 })
await page.locator('main[data-mode=ride]').waitFor({ timeout: 20_000 })
console.log(`${name}: riding after ${since()}`)

await page.evaluate(() => {
  window.numbers = []
  window.city.events.on('numbers', (value) => window.numbers.push(value))
  // Full throttle, so new parts of the city have to be loaded all the time. At a wall, back to the nearest street.
  let slow = 0
  setInterval(() => {
    window.city.steer({ throttle: 1, brake: 0, steer: 0 })
    slow = window.city.speed < 15 ? slow + 1 : 0
    if (slow > 25) {
      window.city.rescue()
      slow = 0
    }
  }, 100)
})
const place = (): Promise<{ x: number; y: number }> => page.evaluate(() => window.city.position)
let metres = 0
let last = await place()
for (let i = 0; i < 25; i++) {
  await page.waitForTimeout(1000)
  const now = await place()
  metres += Math.hypot(now.x - last.x, now.y - last.y)
  last = now
}
const numbers = await page.evaluate(() => window.numbers)
const sorted = numbers.map((n) => n.framesPerSecond).sort((a, b) => a - b)
const at = (share: number): number => sorted[Math.floor(sorted.length * share)] ?? 0
console.log(
  `ride of ${Math.round(metres)} m with ${numbers[0]?.renderer}: FPS middle ${at(0.5)}, slowest tenth ${at(0.1)}, worst ${at(0)}. ` +
    `Longest frame ${Math.max(...numbers.map((n) => n.slowestFrame))} ms, ` +
    `draw calls up to ${Math.max(...numbers.map((n) => n.drawCalls))}, ` +
    `sharpness ${Math.min(...numbers.map((n) => n.sharpness)).toFixed(1)}, ${(server.bytes() / 1e6).toFixed(1)} MB in total`,
)
await browser.close()
server.close()
