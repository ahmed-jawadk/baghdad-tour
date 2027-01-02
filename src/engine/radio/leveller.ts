import { RADIO } from '@/config/radio.ts'

const { guess, silence, louder, quieter, most, least } = RADIO.level

/**
 * Finds out how loud a station is while it plays, and how much to change that. Stations differ by 30 decibels, and the
 * same station can change by 20 from one day to the next, so a list of numbers would soon be wrong.
 */
export class Leveller {
  private loudness: number = guess
  /** The guess counts as much as this many measurements. */
  private heard = 2

  /** Takes one measurement in decibels and returns the change that the station needs now, also in decibels. */
  hear(measured: number): number {
    if (measured > silence) {
      this.heard++
      // Sudden noise is turned down at once. Pauses in a speech or recitation must not be turned up.
      const share = Math.max(measured > this.loudness ? louder : quieter, 1 / this.heard)
      this.loudness += (measured - this.loudness) * share
    }
    return Math.max(least, Math.min(most, RADIO.loudness - this.loudness))
  }
}
