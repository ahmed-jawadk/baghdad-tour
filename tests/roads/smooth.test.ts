import { expect, it } from 'vitest'
import { STEP } from '../../src/config/ride.ts'
import { film, route } from './rider.ts'

/**
 * The rider must glide over a bridge and through an underpass. Hidden steps in the ground once made him jump there
 * every few metres, although every road could be ridden.
 */
it.each([
  ['Al-Jumhuriya Bridge', 'جسر الجمهورية', [-95.4, -36.8], [-709, -598], 0],
  ['Al-Ahrar Bridge', 'جسر الاحرار', [-1395.2, 344.9], [-1069.2, 631.5], 6],
  ['Al-Shuhada Bridge', 'جسر الشهداء', [-1811, 1275.5], [-2001.3, 1061.2], 6],
  ['the underpass at Tahrir', 'نفق السعدون', [132.7, -170.4], [-200, 260], 0],
  ['the underpass in the other direction', 'نفق السعدون', [-169.6, 227.2], [125, -183], 0],
] as const)('is calm on %s', (_, name, from, to, height) => {
  for (const speed of [9, 16]) {
    const states = film(route(name, from, to), speed, height)
    // He is still up there, and not on the street below.
    if (height > 0) expect(Math.min(...states.map(({ up }) => up))).toBeGreaterThan(height - 0.5)
    const change = (of: (i: number) => number): number =>
      states.slice(2).reduce((most, __, i) => Math.max(most, Math.abs(of(i + 2))), 0)
    const up = (i: number): number => states[i]?.up ?? 0
    const pitch = (i: number): number => states[i]?.pitch ?? 0
    /** In units of gravity. More than about a third feels like a bump. */
    const jolt = change((i) => up(i) - 2 * up(i - 1) + up(i - 2)) / STEP ** 2 / 9.81
    /** Degrees per second. */
    const nod = (change((i) => pitch(i) - pitch(i - 1)) / STEP) * (180 / Math.PI)
    expect(states.length * STEP).toBeGreaterThan(12)
    expect(
      { speed, jolt: jolt < 0.6, nod: nod < 14 },
      `${jolt.toFixed(2)} g, ${nod.toFixed(0)}°/s`,
    ).toEqual({
      ...{ speed, jolt: true, nod: true },
    })
  }
})
