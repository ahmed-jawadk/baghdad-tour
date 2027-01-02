import { expect, test, type Page } from '@playwright/test'
import type { Stage } from '../../src/engine/city/stage.ts'
import type { Ride } from '../../src/engine/ride/ride.ts'
import type { CityTerrain } from '../../src/engine/ride/terrain.ts'

/** Parts of the engine that only tests look into. */
interface Inside {
  readonly stage: Stage
  readonly terrain: CityTerrain
  readonly ride: Ride
}

const speedOf = async (page: Page): Promise<number> =>
  Number(/\d+/.exec((await page.getByTestId('speed').textContent()) ?? '')?.[0])

async function getOn(page: Page): Promise<void> {
  await expect(page.locator('main')).toHaveAttribute('data-arrived', 'true', { timeout: 20_000 })
  await page.getByRole('button', { name: 'اركب الدراجة' }).click()
  await expect(page.locator('main')).toHaveAttribute('data-mode', 'ride', { timeout: 15_000 })
}

test.describe('the motorcycle', () => {
  test.use({ locale: 'ar-IQ' })

  test('comes down to the street, rides, brakes and flies again', async ({ page, isMobile }) => {
    test.skip(isMobile, 'a phone has no keyboard')
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
    await page.goto('/')
    await getOn(page)
    await expect(page.getByTestId('here')).toContainText('الباب الشرقي')
    expect(await speedOf(page)).toBe(0)
    await page.keyboard.down('ArrowUp')
    await expect.poll(() => speedOf(page)).toBeGreaterThan(25)
    await page.keyboard.up('ArrowUp')
    await page.keyboard.down('Space')
    await expect.poll(() => speedOf(page)).toBeLessThan(6)
    await page.keyboard.up('Space')
    await page.keyboard.press('Escape')
    await expect(page.locator('main')).toHaveAttribute('data-mode', 'fly')
    await expect(page.getByTestId('speed')).toHaveCount(0)
    await expect(page.getByTestId('ride')).toBeVisible()
    expect(errors).toEqual([])
  })

  test('rides with two thumbs', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'only for touch screens')
    await page.goto('/')
    await getOn(page)
    const press = (id: string, type: string, x = 0): Promise<void> =>
      page.getByTestId(id).evaluate(
        (element, [name, moved]) => {
          const box = element.getBoundingClientRect()
          element.setPointerCapture = () => undefined
          element.dispatchEvent(
            new PointerEvent(name, {
              ...{ bubbles: true, pointerId: 7, pointerType: 'touch' },
              ...{ clientX: box.x + box.width / 2 + moved, clientY: box.y + box.height / 2 },
            }),
          )
        },
        [type, x] as const,
      )
    await press('throttle', 'pointerdown')
    await expect.poll(() => speedOf(page)).toBeGreaterThan(15)
    await press('steer', 'pointerdown')
    await press('steer', 'pointermove', 50)
    await expect(page.getByTestId('steer')).not.toHaveAttribute('aria-valuenow', '0')
    await press('steer', 'pointerup')
    await expect(page.getByTestId('steer')).toHaveAttribute('aria-valuenow', '0')
  })

  test('can start during the first flight', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.goto('/')
    await page.getByTestId('ride').click()
    await expect(page.locator('main')).toHaveAttribute('data-mode', 'landing')
    await expect(page.locator('main')).toHaveAttribute('data-mode', 'ride', { timeout: 20_000 })
    await expect(page.getByTestId('here')).toContainText('الباب الشرقي')
  })

  test('starts exactly on the street that somebody clicks', async ({ page, isMobile }) => {
    await page.goto('/?measure')
    await expect(page.locator('main')).toHaveAttribute('data-arrived', 'true', { timeout: 20_000 })
    // Straight down on Abu Nuwas Street, so no house stands in front of it.
    await page.evaluate(() =>
      window.city.show({ x: -200, y: -240, distance: 260, pitch: 1.4, heading: 2.4 }),
    )
    await page.waitForTimeout(1500)
    /** A place on a street, and where it is on the screen. */
    const spot = await page.evaluate(() => {
      const { stage, terrain } = (window.city as unknown as { parts: Inside }).parts
      const street = terrain.nearestRoad(-215, -250, 2.4)
      if (!street) throw new Error('No street here')
      const point = stage.camera.position.clone().set(street.x, street.up, -street.y)
      point.project(stage.camera)
      return {
        ...{ x: street.x, y: street.y },
        ...{ right: ((point.x + 1) / 2) * innerWidth, down: ((1 - point.y) / 2) * innerHeight },
      }
    })
    if (isMobile) await page.touchscreen.tap(spot.right, spot.down)
    else {
      await page.mouse.move(spot.right, spot.down)
      await expect(page.locator('canvas')).toHaveCSS('cursor', 'pointer')
      await page.mouse.click(spot.right, spot.down)
    }
    await expect(page.locator('main')).toHaveAttribute('data-mode', 'ride', { timeout: 15_000 })
    const { x, y } = await page.evaluate(() => window.city.position)
    expect(Math.hypot(x - spot.x, y - spot.y)).toBeLessThan(1)
  })

  test('does not start when somebody drags the city or clicks on a roof', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'a mouse is more exact')
    await page.goto('/')
    await expect(page.locator('main')).toHaveAttribute('data-arrived', 'true', { timeout: 20_000 })
    const { width, height } = page.viewportSize() ?? { width: 0, height: 0 }
    await page.mouse.move(width / 2, height / 2)
    await page.mouse.down()
    await page.mouse.move(width / 2 + 80, height / 2 + 30, { steps: 5 })
    await page.mouse.up()
    // The sky is certainly not a street.
    await page.mouse.click(width / 2, 12)
    await page.waitForTimeout(500)
    await expect(page.locator('main')).toHaveAttribute('data-mode', 'fly')
  })

  test('finds a street even when the camera looks at the river from high up', async ({ page }) => {
    await page.goto('/?measure')
    await expect(page.locator('main')).toHaveAttribute('data-arrived', 'true', { timeout: 20_000 })
    await page.evaluate(() =>
      window.city.show({ x: -700, y: -520, distance: 2500, pitch: 0.9, heading: 0 }),
    )
    await page.getByTestId('ride').click()
    await expect(page.locator('main')).toHaveAttribute('data-mode', 'ride', { timeout: 20_000 })
    await expect(page.getByTestId('speed')).toBeVisible()
  })

  test('remembers that the sound is off', async ({ page }) => {
    await page.goto('/')
    await getOn(page)
    const button = page.getByRole('button', { name: 'الصوت' })
    const sound = page.getByRole('switch', { name: 'كل الأصوات' })
    await button.click()
    await expect(sound).toBeChecked()
    await sound.click()
    await page.reload()
    await getOn(page)
    await button.click()
    await expect(sound).not.toBeChecked()
  })

  test('changes how loud the street is, and remembers it', async ({ page }) => {
    /** What the loudspeaker of engine, wind and horns is set to. */
    const loud = (): Promise<number> =>
      page.evaluate(() => {
        const { ride } = (window.city as unknown as { parts: Inside }).parts
        return (ride.outlet.input as GainNode).gain.value
      })
    await page.goto('/?measure')
    await getOn(page)
    await expect.poll(loud).toBeCloseTo(0.42, 2)
    const button = page.getByRole('button', { name: 'الصوت' })
    const volume = page.getByRole('slider', { name: 'الدراجة والشارع' })
    await button.click()
    const box = await volume.boundingBox()
    if (!box) throw new Error('No slider here')
    await volume.click({ position: { x: box.width / 2, y: box.height / 2 } })
    await expect(volume).toHaveValue('0.5')
    await expect.poll(loud).toBeCloseTo(0.42 / 4, 2)
    await volume.click({ position: { x: 1, y: box.height / 2 } })
    await expect(volume).toHaveValue('0')
    await expect.poll(loud).toBeCloseTo(0, 2)
    await volume.click({ position: { x: box.width / 2, y: box.height / 2 } })

    await page.reload()
    await getOn(page)
    await expect.poll(loud).toBeCloseTo(0.42 / 4, 2)
  })

  test('closes the sound menu before Escape leaves the motorcycle', async ({ page, isMobile }) => {
    test.skip(isMobile, 'a phone has no keyboard')
    await page.goto('/')
    await getOn(page)
    await page.getByRole('button', { name: 'الصوت' }).click()
    const sound = page.getByRole('switch', { name: 'كل الأصوات' })
    await page.keyboard.press('KeyM')
    await expect(sound).not.toBeChecked()
    await page.keyboard.press('KeyM')
    await expect(sound).toBeChecked()
    await page.keyboard.press('Escape')
    await expect(page.getByTestId('sound-menu')).toHaveCount(0)
    await expect(page.locator('main')).toHaveAttribute('data-mode', 'ride')
    await page.keyboard.press('Escape')
    await expect(page.locator('main')).toHaveAttribute('data-mode', 'fly')
  })
})
