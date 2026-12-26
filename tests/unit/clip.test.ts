import { describe, expect, it } from 'vitest'
import { clipLineToTiles } from '../../data-pipeline/lib/clip.ts'

const length = (points: readonly number[]): number => {
  let sum = 0
  for (let i = 0; i + 3 < points.length; i += 2) {
    const [ax = 0, ay = 0, bx = 0, by = 0] = points.slice(i, i + 4)
    sum += Math.hypot(bx - ax, by - ay)
  }
  return sum
}

describe('cutting roads at tile borders', () => {
  it('leaves a short road alone', () => {
    expect([...clipLineToTiles([10, 10, 50, 60])]).toEqual([
      ['0_0', [{ points: [10, 10, 50, 60], heights: null }]],
    ])
  })

  it('gives both tiles the same border point', () => {
    const pieces = clipLineToTiles([200, 100, 300, 140])
    const left = pieces.get('0_0')?.[0]?.points.slice(-2)
    expect(left).toEqual(pieces.get('1_0')?.[0]?.points.slice(0, 2))
    expect(left?.[0]).toBe(256)
  })

  it('loses no road, even through corners and negative tiles', () => {
    const line = [-700, -300, 256, 256, 900, 1000, 512, 1000, 512, 200]
    const total = [...clipLineToTiles(line).values()]
      .flat()
      .reduce((sum, p) => sum + length(p.points), 0)
    expect(total).toBeCloseTo(length(line), 6)
  })

  it('gives both tiles the same height at the border', () => {
    const pieces = clipLineToTiles([200, 100, 312, 100], [0, 6])
    expect(pieces.get('0_0')?.[0]?.heights).toEqual([0, 3])
    expect(pieces.get('1_0')?.[0]?.heights).toEqual([3, 6])
  })

  it('makes separate pieces when a road leaves a tile and comes back', () => {
    expect(clipLineToTiles([250, 10, 270, 10, 270, 30, 250, 30]).get('0_0')).toHaveLength(2)
  })
})
