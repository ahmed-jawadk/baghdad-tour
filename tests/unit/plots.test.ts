import type { Polygon } from 'polygon-clipping'
import polygonClipping from 'polygon-clipping'
import { describe, expect, it } from 'vitest'
import { makePlots, polygonArea, smallestRectangle } from '../../data-pipeline/lib/plots.ts'
import { seededRandom } from '../../src/shared/random.ts'

const rectangle = (width: number, depth: number, angle = 0): Polygon => [
  [
    [0, 0],
    [width, 0],
    [width, depth],
    [0, depth],
    [0, 0],
  ].map(([x = 0, y = 0]) => [
    x * Math.cos(angle) - y * Math.sin(angle),
    x * Math.sin(angle) + y * Math.cos(angle),
  ]),
]
const total = (plots: readonly Polygon[]): number =>
  plots.reduce((sum, p) => sum + polygonArea(p), 0)
const options = (seed = 1) => ({ targetArea: 200, random: seededRandom(seed) })

describe('plot maker', () => {
  it('fills a normal block with two rows of plots', () => {
    const block = rectangle(120, 40, 0.4)
    const plots = makePlots(block, options())
    expect(total(plots)).toBeCloseTo(4800, 0)
    expect(plots.length).toBeGreaterThan(18)
    expect(plots.length).toBeLessThan(30)
  })

  it('never lets plots overlap', () => {
    const plots = makePlots(rectangle(90, 45, 1.1), options())
    expect(polygonArea((polygonClipping.union([], ...plots)[0] ?? []) as Polygon)).toBeCloseTo(
      total(plots),
      0,
    )
  })

  it('copes with an L-shaped block', () => {
    const block: Polygon = [
      [
        [0, 0],
        [100, 0],
        [100, 30],
        [30, 30],
        [30, 100],
        [0, 100],
        [0, 0],
      ],
    ]
    expect(total(makePlots(block, options())) / polygonArea(block)).toBeGreaterThan(0.93)
  })

  it('keeps a small block whole and drops slivers', () => {
    expect(makePlots(rectangle(15, 14), options())).toHaveLength(1)
    expect(makePlots(rectangle(60, 1.5), options())).toHaveLength(0)
  })

  it('always gives the same result for the same seed', () => {
    const block = rectangle(120, 40)
    expect(makePlots(block, options(7))).toEqual(makePlots(block, options(7)))
    expect(makePlots(block, options(7))).not.toEqual(makePlots(block, options(8)))
  })

  it('finds the smallest rectangle around a turned shape', () => {
    const { length, depth } = smallestRectangle(rectangle(50, 20, 0.7)[0] ?? [])
    expect(length).toBeCloseTo(50, 6)
    expect(depth).toBeCloseTo(20, 6)
  })
})
