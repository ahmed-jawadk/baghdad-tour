import { describe, expect, it } from 'vitest'
import { VEHICLE_TYPES, VEHICLES } from '../../src/config/traffic.ts'
import { buildFleet } from '../../src/engine/traffic/models/all-models.ts'
import { drawnAs, MINIBUS } from '../../src/engine/traffic/models/drawn-as.ts'
import {
  CORNER_NUMBERS,
  JOINT,
  VARIANT_STEP,
  type ModelData,
} from '../../src/engine/traffic/models/vehicle-writer.ts'

const models = buildFleet()

/** The size of one variant, without the things that only some vehicles carry. */
function sizeOf({ corners }: ModelData, variant: number): { low: number[]; high: number[] } {
  const [low, high] = [
    [Infinity, Infinity, Infinity],
    [-Infinity, -Infinity, -Infinity],
  ]
  for (let i = 0; i < corners.length; i += CORNER_NUMBERS) {
    const joint = corners[i + 20] ?? 0
    const owner = Math.floor(joint / VARIANT_STEP)
    if ((owner > 0 && owner - 1 !== variant) || joint % VARIANT_STEP === JOINT.maybe) continue
    for (let k = 0; k < 3; k++) {
      low[k] = Math.min(low[k] ?? 0, corners[i + k] ?? 0)
      high[k] = Math.max(high[k] ?? 0, corners[i + k] ?? 0)
    }
  }
  return { low, high }
}

const DRAWINGS = VEHICLES.flatMap((kind) =>
  drawnAs(kind).variants.map((variant) => ({ kind, variant })),
)

describe.each(DRAWINGS)('the model of a $kind, variant $variant', ({ kind, variant }) => {
  const { near, far } = models[drawnAs(kind).model]
  const { length, width, height, wheelbase, nose } = VEHICLE_TYPES[kind]

  it('is as large as drivers believe it is', () => {
    const { low, high } = sizeOf(near, variant)
    // Forwards is −z. Mirrors and bumpers may stand out a little.
    expect(low[2]).toBeGreaterThan(-(wheelbase / 2 + nose) - 0.2)
    expect(low[2]).toBeLessThan(-(wheelbase / 2 + nose) + 0.35)
    expect(high[2]).toBeGreaterThan(length - wheelbase / 2 - nose - 0.35)
    expect(high[2]).toBeLessThan(length - wheelbase / 2 - nose + 0.2)
    expect((high[0] ?? 0) - (low[0] ?? 0)).toBeGreaterThan(width * 0.8)
    expect((high[0] ?? 0) - (low[0] ?? 0)).toBeLessThan(width + 0.5)
    expect(high[1]).toBeGreaterThan(height * 0.9)
    expect(high[1]).toBeLessThan(height * 1.12)
  })

  it('stands on the street', () => {
    for (const model of [near, far]) {
      expect(sizeOf(model, variant).low[1]).toBeGreaterThan(-0.06)
      // From far away a wheel has only a few corners, and none of them has to be at the very bottom.
      expect(sizeOf(model, variant).low[1]).toBeLessThan(0.08)
    }
  })

  it('has clean numbers and a simple version for far away', () => {
    for (const { corners, index } of [near, far]) {
      expect(corners.every(Number.isFinite)).toBe(true)
      expect(Math.max(...index.slice(0, 5000))).toBeLessThan(corners.length / CORNER_NUMBERS)
      for (let i = 0; i < corners.length; i += CORNER_NUMBERS * 7)
        expect(
          Math.hypot(corners[i + 4] ?? 0, corners[i + 5] ?? 0, corners[i + 6] ?? 0),
        ).toBeGreaterThan(0.5)
    }
    expect(far.index.length).toBeLessThan(near.index.length / 2)
    expect(near.index.length / 3).toBeLessThan(60_000)
  })
})

it('shows every minibus once, and each of them stands on its own wheels', () => {
  const variants = (['kia', 'hiace'] as const).flatMap((kind) => drawnAs(kind).variants)
  expect([...variants].sort()).toEqual(Object.values(MINIBUS).sort())
  const { corners } = models.minibus.near
  const owners = new Set<number>()
  for (let i = 0; i < corners.length; i += CORNER_NUMBERS) {
    const joint = corners[i + 20] ?? 0
    if (joint % VARIANT_STEP === JOINT.wheel) owners.add(Math.floor(joint / VARIANT_STEP) - 1)
  }
  expect([...owners].sort()).toEqual([...variants].sort())
})
