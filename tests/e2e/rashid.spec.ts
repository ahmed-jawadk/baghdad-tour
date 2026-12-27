import { expect, test } from '@playwright/test'
import type { Stage } from '../../src/engine/city/stage.ts'
import type { CityTerrain } from '../../src/engine/ride/terrain.ts'

/** Parts of the engine that only tests look into. */
interface Inside {
  readonly stage: Stage
  readonly terrain: CityTerrain
}

test.describe('the finished street', () => {
  test.use({ locale: 'ar-IQ' })

  for (const renderer of ['webgpu', 'webgl'])
    test(`can be ridden on Al-Rashid Street, within the budget, with ${renderer}`, async ({
      page,
      isMobile,
    }) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
      await page.goto(`/?measure&renderer=${renderer}`)
      const main = page.locator('main')
      await expect(main).toHaveAttribute('data-arrived', 'true', { timeout: 20_000 })
      // Straight down on the street, so no house stands in front of it.
      await page.evaluate(() =>
        window.city.show({ x: -1800, y: 1632, distance: 120, pitch: 1.45, heading: 5.4 }),
      )
      const spotOnScreen = () =>
        page.evaluate(() => {
          const { stage, terrain } = (window.city as unknown as { parts: Inside }).parts
          const street = terrain.streetAt({ x: -1800, y: 1632, up: 0.1 }, 6, 5.4)
          if (!street) return null
          const point = stage.camera.position.clone().set(street.x, street.up, -street.y)
          point.project(stage.camera)
          return {
            right: ((point.x + 1) / 2) * innerWidth,
            down: ((1 - point.y) / 2) * innerHeight,
          }
        })
      await expect.poll(spotOnScreen, { timeout: 15_000 }).not.toBeNull()
      const spot = await spotOnScreen()
      if (!spot) throw new Error('The street is not there')
      if (isMobile) await page.touchscreen.tap(spot.right, spot.down)
      else await page.mouse.click(spot.right, spot.down)
      await expect(main).toHaveAttribute('data-mode', 'ride', { timeout: 15_000 })
      await expect(page.getByTestId('here')).toContainText('شارع الرشيد')
      const numbers = page.getByTestId('numbers')
      await expect
        .poll(async () => Number(/(\d+) draw calls/.exec((await numbers.textContent()) ?? '')?.[1]))
        .toBeLessThan(isMobile ? 200 : 500)
      expect(errors).toEqual([])
    })
})
