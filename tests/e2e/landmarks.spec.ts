import { expect, test, type Page } from '@playwright/test'
import type { LandmarkLayer } from '../../src/engine/city/landmark-layer.ts'

const arrived = (page: Page): Promise<void> =>
  expect(page.locator('main')).toHaveAttribute('data-arrived', 'true', { timeout: 20_000 })

const show = (page: Page, x: number, y: number, distance = 60): Promise<void> =>
  page.evaluate((pose) => window.city.show(pose), { x, y, distance, pitch: 0.5, heading: 0.9 })

/** Asks the engine whether every famous place near the camera is on screen. */
const complete = (page: Page): Promise<boolean> =>
  page.evaluate(
    () =>
      (window.city as unknown as { parts: { landmarks: LandmarkLayer } }).parts.landmarks.complete,
  )

test.describe('famous places', () => {
  test.use({ locale: 'ar-IQ' })

  for (const renderer of ['webgpu', 'webgl'])
    test(`names the artists of نصب الحرية and كهرمانة, with ${renderer}`, async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
      await page.goto(`/?measure&renderer=${renderer}`)
      await arrived(page)
      const card = page.getByTestId('landmark')
      await show(page, 47, 49)
      await expect(card).toContainText('نصب الحرية')
      await expect(card).toContainText('جواد سليم')
      await expect(card).toContainText('رفعة الجادرجي')
      await show(page, 1427, -1832)
      await expect(card).toContainText('محمد غني حكمت', { timeout: 10_000 })
      await expect.poll(() => complete(page), { timeout: 15_000 }).toBe(true)
      expect(errors).toEqual([])
    })

  for (const renderer of ['webgpu', 'webgl'])
    test(`shows the old mosques of the centre, with ${renderer}`, async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
      await page.goto(`/?measure&renderer=${renderer}`)
      await arrived(page)
      for (const [name, x, y] of [
        ['جامع الوزير', -1866, 1283],
        ['مرقد الشيخ الكليني', -1806, 1245],
        ['جامع السراي', -2042, 1557],
        ['جامع الأحمدية', -2120, 1762],
        ['جامع المرادية', -2217, 1961],
        ['جامع الأزبك', -2350, 2072],
      ] as const) {
        await show(page, x, y, 70)
        await expect(page.getByTestId('landmark')).toContainText(name, { timeout: 10_000 })
        await expect.poll(() => complete(page), { timeout: 15_000 }).toBe(true)
      }
      expect(errors).toEqual([])
    })

  for (const renderer of ['webgpu', 'webgl'])
    test(`shows the places from الخلاني to الفردوس, with ${renderer}`, async ({ page }) => {
      // Nine places in different parts of the city have to be loaded one after the other.
      test.setTimeout(60_000)
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
      await page.goto(`/?measure&renderer=${renderer}`)
      await arrived(page)
      for (const [name, x, y] of [
        ['كريكور المنور', 527, 257],
        ['كنيسة اللاتين', -1126, 1234],
        ['رفعة الجادرجي', -270, 502],
        ['نصب الشناشيل', -322, 537],
        ['ساحة الفردوس', 1120, -1460],
        ['جامع 17 رمضان', 1224, -1465],
        ['فندق عشتار', 943, -1538],
        ['فندق فلسطين', 907, -1400],
        ['راسم عمر أحمد', 2196, -2685],
      ] as const) {
        await show(page, x, y, 90)
        await expect(page.getByTestId('landmark')).toContainText(name, { timeout: 10_000 })
        await expect.poll(() => complete(page), { timeout: 15_000 }).toBe(true)
      }
      expect(errors).toEqual([])
    })

  for (const renderer of ['webgpu', 'webgl'])
    test(`shows the places around علاوي الحلة, with ${renderer}`, async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
      await page.goto(`/?measure&renderer=${renderer}`)
      await arrived(page)
      for (const [name, x, y] of [
        ['المحطة العالمية', -2590, -465],
        ['جامع ابن بنية', -2326, -452],
        ['المتحف العراقي', -2238, -4],
        ['نصب الجرار', -2273, -74],
      ] as const) {
        await show(page, x, y, 70)
        await expect(page.getByTestId('landmark')).toContainText(name, { timeout: 10_000 })
        await expect.poll(() => complete(page), { timeout: 15_000 }).toBe(true)
      }
      expect(errors).toEqual([])
    })

  for (const renderer of ['webgpu', 'webgl'])
    test(`shows المتنبي with his sculptor, and the landing behind him, with ${renderer}`, async ({
      page,
    }) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
      await page.goto(`/?measure&renderer=${renderer}`)
      await arrived(page)
      const card = page.getByTestId('landmark')
      await show(page, -1967, 1335, 30)
      await expect(card).toContainText('سعد الربيعي', { timeout: 10_000 })
      await show(page, -1970, 1284, 40)
      await expect(card).toContainText('مرسى المتنبي', { timeout: 10_000 })
      await expect.poll(() => complete(page), { timeout: 15_000 }).toBe(true)
      expect(errors).toEqual([])
    })

  for (const { bridge, x, y, renderer } of [
    { bridge: 'جسر الأحرار', x: -1262, y: 463.5, renderer: 'webgpu' },
    { bridge: 'جسر الأحرار', x: -1262, y: 463.5, renderer: 'webgl' },
    // Here the click also has to find the road between the beams above it.
    { bridge: 'جسر الصرافية', x: -3336, y: 2895.3, renderer: 'webgpu' },
    { bridge: 'جسر الصرافية', x: -3336, y: 2895.3, renderer: 'webgl' },
  ])
    test(`rides over ${bridge} from a click on it, with ${renderer}`, async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
      await page.goto(`/?measure&renderer=${renderer}`)
      await arrived(page)
      // Straight above the place where the bridge rises, so the click has to meet the road at an odd height.
      const pose = { x, y, distance: 60, pitch: 1.5, heading: 0 }
      await page.evaluate((to) => window.city.show(to), pose)
      await expect(page.getByTestId('landmark')).toContainText(bridge, { timeout: 10_000 })
      await expect.poll(() => complete(page), { timeout: 15_000 }).toBe(true)
      const { width, height } = page.viewportSize() ?? { width: 0, height: 0 }
      await page.mouse.click(width / 2, height / 2)
      await expect(page.locator('main')).toHaveAttribute('data-mode', 'ride', { timeout: 15_000 })
      const up = await page.evaluate(
        () =>
          (window.city as unknown as { parts: { ride: { state: { up: number } } } }).parts.ride
            .state.up,
      )
      expect(up).toBeGreaterThan(6.5)
      expect(errors).toEqual([])
    })

  test('keeps a place, and the ride there, when the file of its statue is lost', async ({
    page,
  }) => {
    const errors: string[] = []
    page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
    await page.context().route('**/rusafi*.bin', (route) => route.abort())
    await page.goto('/?measure')
    await arrived(page)
    await show(page, -1631, 1507)
    await expect(page.getByTestId('landmark')).toContainText('تمثال الرصافي', { timeout: 10_000 })
    await expect.poll(() => complete(page), { timeout: 15_000 }).toBe(true)
    // Without this, the test would also pass when the file was never blocked.
    expect(errors.some((text) => text.includes('The statue rusafi-far is missing'))).toBe(true)
  })

  test('closes the card, and shows it again at the next place', async ({ page }) => {
    await page.goto('/?measure')
    await arrived(page)
    const card = page.getByTestId('landmark')
    await show(page, 47, 49)
    await expect(card).toContainText('نصب الحرية')
    await card.getByRole('button', { name: 'إغلاق' }).click()
    await expect(card).toHaveCount(0)
    await show(page, 3492, 1715, 150)
    await expect(card).toContainText('نصب الشهيد', { timeout: 10_000 })
    // Far from everything there is no card.
    await show(page, 900, 900)
    await expect(card).toHaveCount(0)
  })

  for (const [place, card, creator] of [
    ['الجسر المعلق', 'الجسر المعلق', 'ستاينمان'],
    ['نصب إنقاذ الثقافة', 'إنقاذ الثقافة', 'محمد غني حكمت'],
    ['شهريار وشهرزاد', 'شهريار وشهرزاد', 'محمد غني حكمت'],
    ['ساحة النصر', 'عبد المحسن السعدون', 'طه وهيب'],
    ['ساحة الرصافي', 'تمثال الرصافي', 'إسماعيل فتاح الترك'],
  ] as const)
    test(`is reached from the list of places: ${place}`, async ({ page, isMobile }) => {
      await page.goto('/?measure')
      await arrived(page)
      await page.getByRole('button', { name: 'افتح القائمة' }).click()
      // On a phone the list needs the whole height, and nothing may cover its last places.
      await expect(page.getByTestId('ride')).toBeVisible({ visible: !isMobile })
      await page.getByRole('button', { name: place, exact: true }).click()
      const shown = page.getByTestId('landmark')
      await expect(shown).toContainText(card, { timeout: 15_000 })
      await expect(shown).toContainText(creator)
      await expect.poll(() => complete(page), { timeout: 15_000 }).toBe(true)
    })

  for (const [place, card] of [
    ['قبر الست زبيدة', 'زمرد خاتون'],
    ['الشيخ عمر', 'السهروردي'],
    ['الباب الوسطاني', 'باب الظفرية'],
    ['الشيخ معروف', 'معروف الكرخي'],
    // This ride begins between two mosques, on the ramp that leads onto the bridge.
    ['جسر الشهداء', 'مرقد الشيخ الكليني'],
    ['ساحة الخلاني', 'نصب الشناشيل'],
    // Only a few metres of its street see this front, and the rider looks aside to it.
    ['اتحاد الصناعات', 'رفعة الجادرجي'],
    ['مرقد الخلاني', 'أخذت ساحة الخلاني اسمها'],
    ['الحضرة القادرية', 'عبد القادر الكيلاني'],
    // The Latin church is almost as close, and its card may not win.
    ['مرقد النوبختي', 'ثالث السفراء الأربعة'],
    ['مقهى الزهاوي', 'جميل صدقي الزهاوي'],
    ['ساحة الفردوس', 'دجلة والفرات'],
    ['المسرح الوطني', 'راسم عمر أحمد'],
    // Seen from 400 m away, because nearer to it the street shows only its lower half.
    ['برج البنك المركزي', 'زها حديد'],
    ['المحطة العالمية', 'ولسن'],
    ['جامع ابن بنية', 'قحطان المدفعي'],
    // نصب الجرار stands closer to this street, but its card may not win.
    ['المتحف العراقي', 'فيرنر مارش'],
    ['ساحة النسور', 'ميران السعدي'],
    ['متنزه الزوراء', 'جداريتان'],
  ] as const)
    test(`begins a ride in front of a famous place: ${place}`, async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      await page.goto('/?measure')
      await arrived(page)
      await page.getByRole('button', { name: 'افتح القائمة' }).click()
      await page.getByRole('button', { name: place, exact: true }).click()
      await expect(page.getByTestId('landmark')).toContainText(card, { timeout: 15_000 })
      await expect.poll(() => complete(page), { timeout: 15_000 }).toBe(true)
      await page.getByRole('button', { name: 'اركب الدراجة' }).click()
      await expect(page.locator('main')).toHaveAttribute('data-mode', 'ride', { timeout: 15_000 })
      // The street is still close enough to read about the place.
      await expect(page.getByTestId('landmark')).toContainText(card)
      expect(errors).toEqual([])
    })

  test('speaks English too', async ({ page }) => {
    await page.goto('/?measure')
    await arrived(page)
    await page.getByRole('button', { name: 'English' }).click()
    await show(page, 47, 49)
    await expect(page.getByTestId('landmark')).toContainText('Sculptor Jawad Saleem')
  })

  // A ride begins on the nearest flat street. Next to this bridge, that was one which passes beside the ramp.
  test('begins the ride to جسر الصرافية on the street that leads onto it', async ({ page }) => {
    await page.goto('/')
    await arrived(page)
    await page.getByRole('button', { name: 'افتح القائمة' }).click()
    await page.getByRole('button', { name: 'جسر الصرافية' }).click()
    await page.getByRole('button', { name: 'اركب الدراجة' }).click()
    await expect(page.locator('main')).toHaveAttribute('data-mode', 'ride', { timeout: 15_000 })
    await expect(page.getByTestId('here')).toContainText('شارع براثا')
  })
})
