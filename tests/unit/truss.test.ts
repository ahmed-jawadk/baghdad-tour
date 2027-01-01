import { describe, expect, it } from 'vitest'
import { slantedIn } from '../../src/engine/city/landmarks/kit/bridge/truss.ts'

describe('the slanted bars of جسر الصرافية', () => {
  const bars = (last: number, piers: readonly number[], crossed: boolean) =>
    Array.from({ length: last - 2 }, (_, i) => slantedIn(i + 1, last, piers, crossed))

  it('come down to both sides of a pier, and meet in the middle of a long frame', () => {
    const long = bars(14, [3, 11], false).map(([bar]) => bar)
    expect(long).toHaveLength(12)
    // The photo of 2012: every bar leans away from the closest pier.
    for (const bar of long) {
      const [top = 0, foot = 0] = bar ?? []
      const away = (i: number): number => Math.min(Math.abs(i - 3), Math.abs(i - 11))
      expect(away(top)).toBeLessThan(away(foot))
    }
  })

  it('cross in the middle of a short frame', () => {
    expect(bars(5, [], true)).toEqual([
      [[1, 2]],
      [
        [2, 3],
        [3, 2],
      ],
      [[4, 3]],
    ])
  })
})
