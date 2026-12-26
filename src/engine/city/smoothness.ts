import { FRAME_TIME, type Quality } from '@/config/city.ts'

/** Frames to wait after making something simpler before trying the better picture again. */
const PATIENCE = 900
const LEAST_DETAIL = 0.45
const DETAIL_STEP = 0.18

/**
 * Keeps the movement smooth on every device. When frames take too long, the picture first gets a little softer and
 * then the detailed area smaller. When there is time left, everything comes back in the opposite order.
 * Loading makes single frames slow, so it looks at the middle value of many.
 */
export class Smoothness {
  sharpness: number
  /** Size of the detailed area, from 1 down to LEAST_DETAIL. */
  detail = 1
  private readonly times: number[] = []
  private rest = 0
  private readonly quality: Pick<Quality, 'sharpest' | 'softest'>

  constructor(quality: Pick<Quality, 'sharpest' | 'softest'>, screen: number) {
    this.quality = { ...quality, sharpest: Math.min(quality.sharpest, screen) }
    this.sharpness = this.quality.sharpest
  }

  /** Returns true when something has to change. */
  measure(milliseconds: number): boolean {
    this.rest--
    this.times.push(milliseconds)
    if (this.times.length < FRAME_TIME.checkEvery) return false
    const middle = this.times.sort((a, b) => a - b)[this.times.length >> 1] ?? 0
    this.times.length = 0
    if (middle > FRAME_TIME.slow) {
      this.rest = PATIENCE
      // Three times too slow needs a bigger step than slightly too slow.
      return this.simpler(Math.min(4, Math.round(middle / FRAME_TIME.slow)))
    }
    return middle < FRAME_TIME.fast && this.rest <= 0 && this.better()
  }

  private simpler(steps: number): boolean {
    const { softest } = this.quality
    if (this.sharpness > softest + 0.001) {
      this.sharpness = Math.max(softest, this.sharpness - FRAME_TIME.step * steps)
      return true
    }
    if (this.detail <= LEAST_DETAIL) return false
    this.detail = Math.max(LEAST_DETAIL, this.detail - DETAIL_STEP * steps)
    return true
  }

  private better(): boolean {
    if (this.detail < 1) {
      this.detail = Math.min(1, this.detail + DETAIL_STEP)
      return true
    }
    if (this.sharpness > this.quality.sharpest - 0.001) return false
    this.sharpness = Math.min(this.quality.sharpest, this.sharpness + FRAME_TIME.step)
    return true
  }
}
