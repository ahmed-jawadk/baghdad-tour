import { chromium, type Browser, type CDPSession, type Page } from '@playwright/test'
import type { CityNumbers, CityView } from '../../src/engine/city/city-view.ts'

export const DEVICES = {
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
export type DeviceName = keyof typeof DEVICES

declare global {
  interface Window {
    city: CityView
    numbers: CityNumbers[]
  }
}

/** Real Chrome with the size and speed of a device. */
export async function openChrome(
  name: DeviceName,
  strong: boolean,
): Promise<{ browser: Browser; page: Page; session: CDPSession }> {
  const device = DEVICES[name]
  const browser = await chromium.launch({
    channel: 'chrome',
    args: [
      ...['--enable-unsafe-webgpu', '--ignore-gpu-blocklist', '--enable-gpu'],
      // Laptops often have two graphics chips. Chrome takes the weaker one unless it is told otherwise.
      ...(strong ? ['--use-angle=d3d11', '--force_high_performance_gpu'] : []),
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
  return { browser, page, session }
}
