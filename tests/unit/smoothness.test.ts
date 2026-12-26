import { describe, expect, it } from 'vitest'
import { FRAME_TIME } from '../../src/config/city.ts'
import { Smoothness } from '../../src/engine/city/smoothness.ts'

const quality = { sharpest: 1.5, softest: 0.7 }
const run = (smoothness: Smoothness, milliseconds: number, checks: number): void => {
  for (let i = 0; i < checks * FRAME_TIME.checkEvery; i++) smoothness.measure(milliseconds)
}

describe('keeping the movement smooth', () => {
  it('is never sharper than the screen', () => {
    expect(new Smoothness(quality, 1).sharpness).toBe(1)
    expect(new Smoothness(quality, 3).sharpness).toBe(1.5)
  })

  it('stays as it is on a fast device', () => {
    const smoothness = new Smoothness(quality, 2)
    run(smoothness, 8.3, 50)
    expect([smoothness.sharpness, smoothness.detail]).toEqual([1.5, 1])
  })

  it('ignores a few slow frames while loading', () => {
    const smoothness = new Smoothness(quality, 2)
    for (let i = 0; i < 300; i++) smoothness.measure(i % 5 === 0 ? 120 : 9)
    expect(smoothness.sharpness).toBe(1.5)
  })

  it('first softens the picture and only then makes the detailed area smaller', () => {
    const smoothness = new Smoothness(quality, 2)
    run(smoothness, 24, 4)
    expect(smoothness.sharpness).toBeLessThan(1.5)
    expect(smoothness.detail).toBe(1)
    run(smoothness, 60, 10)
    expect(smoothness.sharpness).toBe(0.7)
    expect(smoothness.detail).toBeCloseTo(0.45)
  })

  it('brings everything back when there is time again', () => {
    const smoothness = new Smoothness(quality, 2)
    run(smoothness, 60, 10)
    run(smoothness, 9, 80)
    expect(smoothness.sharpness).toBeCloseTo(1.5)
    expect(smoothness.detail).toBe(1)
  })
})
