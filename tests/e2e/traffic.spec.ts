import { expect, test, type Page } from '@playwright/test'
import type { Fleet } from '../../src/engine/traffic/fleet.ts'
import type { Traffic } from '../../src/engine/traffic/traffic.ts'

/** Parts of the engine that only tests look into. */
interface Inside {
  readonly traffic: Traffic
  readonly fleet: Fleet
}

async function open(page: Page, query: string): Promise<string[]> {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
  await page.goto(`/?measure${query}`)
  await expect(page.locator('main')).toHaveAttribute('data-arrived', 'true', { timeout: 20_000 })
  await expect
    .poll(
      () =>
        page.evaluate(
          () => (window.city as unknown as { parts: Inside }).parts.traffic.vehicles.length,
        ),
      { timeout: 15_000 },
    )
    .toBeGreaterThan(25)
  return errors
}

/** Kilometres per hour of everybody, and who they are. */
const look = (page: Page) =>
  page.evaluate(() => {
    const { traffic } = (window.city as unknown as { parts: Inside }).parts
    return {
      kinds: [...new Set(traffic.vehicles.map(({ kind }) => kind))],
      moving: traffic.vehicles.filter(({ speed }) => speed > 1).length,
      tram: traffic.tram && { x: traffic.tram.x, y: traffic.tram.y },
    }
  })

for (const renderer of ['', '&renderer=webgl'])
  test(`fills the streets around ساحة التحرير${renderer ? ' with WebGL 2' : ''}`, async ({
    page,
  }) => {
    const errors = await open(page, renderer)
    const { kinds, moving } = await look(page)
    expect(moving).toBeGreaterThan(8)
    expect(kinds).toEqual(expect.arrayContaining(['motorcycle', 'tuktuk', 'kia']))
    expect(errors).toEqual([])
  })

test('drives along while you ride, and nobody drives through you', async ({ page }) => {
  await page.goto('/?measure')
  await page.getByTestId('ride').click({ timeout: 20_000 })
  await expect(page.locator('main')).toHaveAttribute('data-mode', 'ride', { timeout: 20_000 })
  const deepest = await page.evaluate(async () => {
    const { traffic } = (window.city as unknown as { parts: Inside }).parts
    let most = 0
    for (let i = 0; i < 50; i++) {
      window.city.steer({ throttle: 0.6, brake: 0, steer: 0 })
      await new Promise((done) => setTimeout(done, 100))
      const { x, y } = window.city.position
      most = Math.max(most, traffic.touch(x, y, 0.3, 0.3, 1)?.depth ?? 0)
    }
    return most
  })
  expect(deepest).toBeLessThan(0.25)
  expect((await look(page)).moving).toBeGreaterThan(5)
})

test('has a tram on شارع الرشيد', async ({ page }) => {
  await open(page, '')
  await page.evaluate(() =>
    window.city.show({ x: -1830, y: 1660, distance: 90, pitch: 0.6, heading: 5.4 }),
  )
  await expect.poll(async () => (await look(page)).tram, { timeout: 20_000 }).not.toBeNull()
  const first = (await look(page)).tram
  await expect
    .poll(
      async () => {
        const now = (await look(page)).tram
        return first && now ? Math.hypot(now.x - first.x, now.y - first.y) : 0
      },
      { timeout: 25_000 },
    )
    .toBeGreaterThan(5)
})
