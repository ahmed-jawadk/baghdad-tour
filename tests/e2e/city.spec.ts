import { expect, test, type Page } from '@playwright/test'

/** How many different colours the middle of the screen has. A blank or broken picture has almost none. */
async function countColours(page: Page): Promise<number> {
  const picture = await page.locator('canvas').screenshot({ type: 'png' })
  return page.evaluate(async (base64) => {
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
    const image = await createImageBitmap(new Blob([bytes], { type: 'image/png' }))
    const canvas = new OffscreenCanvas(image.width, image.height)
    const context = canvas.getContext('2d')
    context?.drawImage(image, 0, 0)
    const pixels = context?.getImageData(0, 0, image.width, image.height).data ?? []
    const seen = new Set<number>()
    for (let i = 0; i < pixels.length; i += 404)
      seen.add(((pixels[i] ?? 0) << 16) | ((pixels[i + 1] ?? 0) << 8) | (pixels[i + 2] ?? 0))
    return seen.size
  }, picture.toString('base64'))
}

/** The share of pixels, from 0 to 1, that change clearly between any two pictures that follow each other. */
async function countJumps(page: Page, pictures: readonly Buffer[]): Promise<number> {
  return page.evaluate(
    async (list) => {
      const read = async (base64: string): Promise<Uint8ClampedArray> => {
        const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
        const image = await createImageBitmap(new Blob([bytes], { type: 'image/png' }))
        const context = new OffscreenCanvas(image.width, image.height).getContext('2d')
        if (!context) throw new Error('This browser cannot read pictures')
        context.drawImage(image, 0, 0)
        return context.getImageData(0, 0, image.width, image.height).data
      }
      const pixels = await Promise.all(list.map(read))
      const size = pixels[0]?.length ?? 0
      let jumps = 0
      for (let i = 0; i < size; i += 4) {
        const change = (a: Uint8ClampedArray, b: Uint8ClampedArray): number =>
          [0, 1, 2].reduce((sum, c) => sum + Math.abs((a[i + c] ?? 0) - (b[i + c] ?? 0)), 0)
        if (pixels.some((now, k) => k > 0 && change(pixels[k - 1] ?? now, now) > 45)) jumps++
      }
      return jumps / (size / 4)
    },
    pictures.map((picture) => picture.toString('base64')),
  )
}

/** A view into the middle of Al-Zawraa Park, the largest green area in the city. */
const ZAWRAA = { x: -2880, y: -1485, distance: 6000, pitch: 0.6, heading: 0.4 } as const

const arrived = (page: Page): Promise<void> =>
  expect(page.locator('main')).toHaveAttribute('data-arrived', 'true', { timeout: 20_000 })

function collectErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
  return errors
}

test.describe('the city in 3D', () => {
  test.use({ locale: 'ar-IQ' })

  test('opens on Tahrir Square without errors', async ({ page }) => {
    const errors = collectErrors(page)
    await page.goto('/')
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await arrived(page)
    await expect(page.getByTestId('here')).toContainText('الباب الشرقي')
    await expect(page.getByRole('link', { name: 'OpenStreetMap' })).toBeVisible()
    await expect(page.getByTestId('numbers')).toHaveCount(0)
    expect(await countColours(page)).toBeGreaterThan(1500)
    expect(errors).toEqual([])
  })

  test('draws the same city on devices without WebGPU, within the budget', async ({
    page,
    isMobile,
  }) => {
    const errors = collectErrors(page)
    await page.goto('/?renderer=webgl&measure')
    await arrived(page)
    const numbers = page.getByTestId('numbers')
    await expect(numbers).toContainText('WebGL 2')
    expect(await countColours(page)).toBeGreaterThan(1500)
    // The first pictures also draw all shadows, so wait for a calm one.
    const limit = isMobile ? 200 : 500
    await expect
      .poll(async () => Number(/(\d+) draw calls/.exec((await numbers.textContent()) ?? '')?.[1]))
      .toBeLessThan(limit)
    expect(errors).toEqual([])
  })

  for (const renderer of ['webgpu', 'webgl'])
    test(`keeps a park calm while zooming from high up, with ${renderer}`, async ({ page }) => {
      await page.goto(`/?measure&renderer=${renderer}`)
      await arrived(page)
      const { width, height } = page.viewportSize() ?? { width: 0, height: 0 }
      const clip = { x: width / 2 - 100, y: height / 2 - 100, width: 200, height: 200 }
      const look = async (closer: number, wait: number): Promise<void> => {
        const pose = { ...ZAWRAA, distance: ZAWRAA.distance * (1 - closer) }
        await page.evaluate((p) => window.city.show(p), pose)
        await page.waitForTimeout(wait)
      }
      await look(0, 1500)
      const pictures: Buffer[] = []
      // Steps so small that nothing should visibly move. When layers flicker, half of the park jumps here.
      for (let i = 0; i < 6; i++) {
        await look(i * 0.0004, 60)
        pictures.push(await page.screenshot({ clip }))
      }
      expect(await countJumps(page, pictures)).toBeLessThan(0.15)
    })

  test('goes to حي القاهرة and names a street there', async ({ page }) => {
    await page.goto('/')
    await arrived(page)
    await page.getByRole('button', { name: 'افتح القائمة' }).click()
    await page.getByRole('button', { name: 'حي القاهرة' }).click()
    await expect(page.getByTestId('here')).toContainText('حي القاهرة')
    await expect(page.getByTestId('here')).toContainText('محلة')
  })

  test('moves with the keyboard and turns back to the north', async ({ page }) => {
    await page.goto('/')
    await arrived(page)
    const compass = page.getByRole('button', { name: 'اتجه نحو الشمال' })
    /** 1 when the needle points up. A full circle counts as north too. */
    const north = async (): Promise<number> => {
      const style = (await compass.locator('svg').getAttribute('style')) ?? ''
      return Math.cos(Number(/rotate\((.+)rad\)/.exec(style)?.[1]))
    }
    await compass.click()
    await expect.poll(north).toBeGreaterThan(0.999)
    await page.locator('canvas').focus()
    await page.keyboard.down('KeyE')
    await expect.poll(north).toBeLessThan(0.9)
    await page.keyboard.up('KeyE')
    await compass.click()
    await expect.poll(north).toBeGreaterThan(0.999)
  })

  test('continues on the flat map at the same place, and back', async ({ page }) => {
    await page.goto('/')
    await arrived(page)
    await page.getByRole('button', { name: 'افتح القائمة' }).click()
    await page.getByRole('button', { name: 'الكاظمية', exact: true }).click()
    await expect(page.getByTestId('here')).not.toContainText('الباب الشرقي')
    await page.getByRole('button', { name: 'الخريطة' }).click()
    await expect(page.getByTestId('centre')).toContainText('الكاظمية')
    await page.getByRole('button', { name: 'المدينة', exact: true }).click()
    await expect(page.getByTestId('here')).toContainText('الكاظمية')
  })
})
