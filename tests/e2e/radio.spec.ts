import { expect, test, type Page } from '@playwright/test'
import { RADIO_STATIONS } from '../../src/content/radio-stations.ts'

/** Twenty seconds of a quiet tone, as a station would send them. */
function tone(): Buffer {
  const rate = 8000
  const sound = Buffer.alloc(rate * 20, 128).map((_, i) => 128 + Math.round(Math.sin(i / 3) * 12))
  const head = Buffer.alloc(44)
  head.write('RIFF', 0)
  head.writeUInt32LE(36 + sound.length, 4)
  head.write('WAVEfmt ', 8)
  head.writeUInt32LE(16, 16)
  head.writeUInt16LE(1, 20)
  head.writeUInt16LE(1, 22)
  head.writeUInt32LE(rate, 24)
  head.writeUInt32LE(rate, 28)
  head.writeUInt16LE(1, 32)
  head.writeUInt16LE(8, 34)
  head.write('data', 36)
  head.writeUInt32LE(sound.length, 40)
  return Buffer.concat([head, sound])
}

/** Stands in for the directory and all stations, so tests never count as listeners. Returns what was asked. */
async function pretend(page: Page, offAir: readonly number[] = []): Promise<string[]> {
  const asked: string[] = []
  const headers = { 'access-control-allow-origin': '*' }
  await page.route('https://*.radio-browser.info/**', (route) => {
    const { pathname } = new URL(route.request().url())
    asked.push(pathname)
    const json = pathname.endsWith('/servers')
      ? [{ name: 'de1.api.radio-browser.info' }]
      : RADIO_STATIONS.map(({ id }, i) => ({
          ...{ stationuuid: id, url_resolved: `https://station.test/${i}` },
        }))
    return route.fulfill({ json, headers })
  })
  const body = tone()
  await page.route('https://station.test/*', (route) => {
    const place = Number(new URL(route.request().url()).pathname.slice(1))
    return offAir.includes(place)
      ? route.fulfill({ status: 404, headers })
      : route.fulfill({ body, contentType: 'audio/wav', headers })
  })
  return asked
}

async function getOn(page: Page): Promise<void> {
  await expect(page.locator('main')).toHaveAttribute('data-arrived', 'true', { timeout: 20_000 })
  await page.getByTestId('ride').click()
  await expect(page.locator('main')).toHaveAttribute('data-mode', 'ride', { timeout: 15_000 })
}

async function hears(page: Page, place: number): Promise<void> {
  await expect(page.getByTestId('radio')).toHaveAttribute('data-state', 'playing')
  await expect(page.getByTestId('station')).toHaveText(RADIO_STATIONS[place]?.name.ar ?? '')
}

test.describe('the radio', () => {
  test.use({ locale: 'ar-IQ' })

  test('changes stations with the keyboard and remembers the last one', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'a phone has no keyboard')
    // Loads the city twice.
    test.slow()
    const asked = await pretend(page)
    await page.goto('/')
    await getOn(page)
    expect(asked).toEqual([])
    await page.keyboard.press('KeyF')
    await hears(page, 0)
    await page.keyboard.press('KeyE')
    await hears(page, 1)
    await page.keyboard.press('KeyQ')
    await page.keyboard.press('KeyQ')
    await hears(page, RADIO_STATIONS.length - 1)
    await page.keyboard.press('KeyF')
    await expect(page.getByTestId('radio-switch')).toBeVisible()

    await page.reload()
    await getOn(page)
    await page.getByTestId('radio-switch').click()
    await hears(page, RADIO_STATIONS.length - 1)
  })

  test('skips a station that is off the air', async ({ page }) => {
    await pretend(page, [1])
    await page.goto('/')
    await getOn(page)
    await page.getByTestId('radio-switch').click()
    await hears(page, 0)
    await page.getByRole('button', { name: 'المحطة التالية' }).click()
    await expect(page.getByTestId('station')).toContainText('لا بث الآن')
    await hears(page, 2)
  })

  test('leaves the brake alone after a click, and never gets in the way of riding', async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, 'a phone has no keyboard')
    await pretend(page)
    await page.goto('/')
    await getOn(page)
    await page.getByTestId('radio-switch').click()
    await hears(page, 0)
    await page.getByRole('button', { name: 'المحطة التالية' }).click()
    await hears(page, 1)
    await page.keyboard.press('Space')
    await page.waitForTimeout(300)
    await hears(page, 1)
  })

  test('pauses above the city and with the sound off', async ({ page }) => {
    await pretend(page)
    await page.goto('/')
    await getOn(page)
    await page.getByTestId('radio-switch').click()
    await hears(page, 0)
    await page.getByRole('button', { name: 'حلّق فوق المدينة' }).click()
    await expect(page.getByTestId('radio')).toHaveCount(0)
    await expect(page.locator('main')).toHaveAttribute('data-mode', 'fly')
    await page.getByTestId('ride').click()
    await expect(page.locator('main')).toHaveAttribute('data-mode', 'ride', { timeout: 15_000 })
    await hears(page, 0)

    await page.getByRole('button', { name: 'الصوت' }).click()
    const sound = page.getByRole('switch', { name: 'كل الأصوات' })
    await sound.click()
    await expect(page.getByTestId('radio')).toHaveCount(0)
    await page.getByTestId('radio-switch').click()
    await hears(page, 0)
    await page.getByRole('button', { name: 'الصوت' }).click()
    await expect(sound).toBeChecked()
  })

  test('changes the volume with keys and slider, and remembers it', async ({ page, isMobile }) => {
    test.skip(isMobile, 'a phone has no keyboard')
    // Loads the city twice.
    test.slow()
    await pretend(page)
    await page.goto('/')
    await getOn(page)
    await page.keyboard.press('KeyF')
    await hears(page, 0)
    const volume = page.getByRole('slider', { name: 'صوت الراديو' })
    await expect(volume).toHaveValue('0.8')
    await page.keyboard.press('KeyZ')
    await expect(volume).toHaveValue('0.7')
    await page.keyboard.press('KeyX')
    await page.keyboard.press('KeyX')
    await expect(volume).toHaveValue('0.9')

    const box = await volume.boundingBox()
    if (!box) throw new Error('No slider here')
    await page.mouse.click(box.x + box.width * 0.25, box.y + box.height / 2)
    const chosen = await volume.inputValue()
    expect(Number(chosen)).toBeLessThan(0.4)
    // After the mouse lets go, the arrows belong to the motorcycle again.
    await expect(volume).not.toBeFocused()
    await page.keyboard.down('ArrowUp')
    await expect.poll(() => page.getByTestId('speed').textContent()).toMatch(/[1-9]/)
    await page.keyboard.up('ArrowUp')
    await expect(volume).toHaveValue(chosen)

    await page.reload()
    await getOn(page)
    await page.keyboard.press('KeyF')
    await expect(volume).toHaveValue(chosen)
  })

  test('obeys a gamepad, one step for every press', async ({ page, isMobile }) => {
    test.skip(isMobile, 'gamepads are for the big screen')
    await pretend(page)
    await page.addInitScript(() => {
      const buttons = Array.from({ length: 17 }, () => ({
        pressed: false,
        touched: false,
        value: 0,
      }))
      const pad = { connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons }
      Object.assign(window, { padButtons: buttons })
      navigator.getGamepads = () => [pad as unknown as Gamepad]
    })
    const press = async (button: number): Promise<void> => {
      for (const pressed of [true, false]) {
        await page.evaluate(
          ([at, down]) => {
            const { padButtons } = window as unknown as { padButtons: { pressed: boolean }[] }
            const found = padButtons[at]
            if (found) found.pressed = down
          },
          [button, pressed] as const,
        )
        await page.waitForTimeout(250)
      }
    }
    await page.goto('/')
    await getOn(page)
    await press(3)
    await hears(page, 0)
    await press(15)
    await hears(page, 1)
    await press(14)
    await hears(page, 0)
    await press(13)
    await expect(page.getByRole('slider', { name: 'صوت الراديو' })).toHaveValue('0.7')
    await press(3)
    await expect(page.getByTestId('radio-switch')).toBeVisible()
  })

  test('says so without a connection', async ({ page }) => {
    await page.route('https://*.radio-browser.info/**', (route) => route.abort())
    await page.goto('/')
    await getOn(page)
    await page.getByTestId('radio-switch').click()
    await expect(page.getByTestId('station')).toHaveText('لا محطة تجيب')
    await page.getByRole('button', { name: 'أطفئ الراديو' }).click()
    await expect(page.getByTestId('radio-switch')).toBeVisible()
  })
})
