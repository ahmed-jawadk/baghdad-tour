import { expect, test, type Page } from '@playwright/test'

/** Colours on the canvas. A blank or broken map has almost none. */
const countColours = (page: Page): Promise<number> =>
  page.evaluate(() => {
    const canvas = document.querySelector('canvas')
    const pixels = canvas?.getContext('2d')?.getImageData(0, 0, canvas.width, canvas.height).data
    const seen = new Set<number>()
    for (let i = 0; pixels && i < pixels.length; i += 404) {
      seen.add(((pixels[i] ?? 0) << 16) | ((pixels[i + 1] ?? 0) << 8) | (pixels[i + 2] ?? 0))
    }
    return seen.size
  })

test.describe('Arabic', () => {
  test.use({ locale: 'ar-IQ' })

  test('opens on Tahrir Square, right to left', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
    await page.goto('/#map')
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await expect(page.getByTestId('centre')).toContainText('الباب الشرقي')
    await expect(page.getByRole('link', { name: 'OpenStreetMap' })).toBeVisible()
    await expect.poll(() => countColours(page)).toBeGreaterThan(25)
    expect(errors).toEqual([])
  })

  test('flies to حي القاهرة and names a building there', async ({ page, isMobile }) => {
    await page.goto('/#map')
    if (isMobile) await page.getByRole('button', { name: 'افتح القائمة' }).click()
    await page.getByRole('button', { name: 'حي القاهرة' }).click()
    await expect(page.getByTestId('centre')).toContainText('حي القاهرة')
    await page.locator('canvas').focus()
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('selection')).toContainText('حي القاهرة')
    await expect(page.getByTestId('selection')).toContainText('بلدية الأعظمية')
  })

  test('loads the picture of the whole city only after zooming out', async ({ page }) => {
    const files: string[] = []
    page.on('response', (response) => files.push(response.url()))
    await page.goto('/#map')
    await expect(page.getByTestId('centre')).toBeVisible()
    expect(files.some((url) => url.endsWith('fabric.bin'))).toBe(false)
    for (let i = 0; i < 6; i++) await page.getByRole('button', { name: 'تصغير' }).click()
    await expect.poll(() => files.some((url) => url.endsWith('fabric.bin'))).toBe(true)
    await expect.poll(() => countColours(page)).toBeGreaterThan(100)
  })
})

test.describe('English', () => {
  test.use({ locale: 'en-US' })

  test('switches language and remembers it', async ({ page }) => {
    await page.goto('/#map')
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr')
    await expect(page.getByTestId('centre')).toContainText('Bab Al-Sharqi')
    await page.getByRole('button', { name: 'العربية' }).click()
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
  })
})
