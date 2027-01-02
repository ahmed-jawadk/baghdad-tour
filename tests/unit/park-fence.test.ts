import { describe, expect, it } from 'vitest'
import { PARK_FENCE } from '../../src/config/park-fence.ts'
import { BoxWriter, FINISHES, NUMBERS_PER_BOX } from '../../src/engine/city/build/box-writer.ts'
import { addParkFences } from '../../src/engine/city/build/park-fence.ts'
import { buildTile } from '../../src/engine/city/build/tile-build.ts'
import { NOTHING_PLANTED, type Tile } from '../../src/shared/tile.ts'

const draw = (fences: number[][]): Record<'boxes' | 'fine' | 'railings', number[][]> => {
  const writers = {
    boxes: new BoxWriter(0, 0),
    fine: new BoxWriter(0, 0),
    railings: new BoxWriter(0, 0),
  }
  addParkFences(writers, fences)
  const listOf = (writer: BoxWriter): number[][] => {
    const numbers = [...writer.finish()]
    return Array.from({ length: numbers.length / NUMBERS_PER_BOX }, (_, i) =>
      numbers.slice(i * NUMBERS_PER_BOX, (i + 1) * NUMBERS_PER_BOX),
    )
  }
  return {
    boxes: listOf(writers.boxes),
    fine: listOf(writers.fine),
    railings: listOf(writers.railings),
  }
}

describe('the fence of متنزه الزوراء', () => {
  it('puts one post at every end and corner, and a panel into every gap', () => {
    const { every } = PARK_FENCE
    const { boxes, railings } = draw([[10, 50, 10 + every * 4, 50, 10 + every * 4, 50 + every * 2]])
    const posts = boxes.filter((box) => Math.abs((box[5] ?? 0) - PARK_FENCE.post.high - 0.1) < 0.01)
    expect(posts).toHaveLength(7)
    expect(new Set(posts.map(([x, z]) => `${x?.toFixed(1)} ${z?.toFixed(1)}`)).size).toBe(7)
    expect(railings).toHaveLength(6)
    expect(railings.every((box) => box[8] === FINISHES.indexOf('squares'))).toBe(true)
  })

  it('draws no panel where a piece is as short as a post', () => {
    expect(draw([[10, 50, 10.4, 50]]).railings).toHaveLength(0)
    expect(draw([]).boxes).toHaveLength(0)
  })

  const tile: Tile = {
    ...{ tx: 0, ty: 0, roads: [], areas: [], buildings: [], pavements: [] },
    ...NOTHING_PLANTED,
    ...{ beyond: [], tracks: [] },
    fences: [[20, 60, 120, 60]],
  }

  it('stops the motorcycle from both sides', () => {
    const count = (one: Tile): number => buildTile(one).ride.walls.items.length
    expect(count(tile)).toBeGreaterThan(count({ ...tile, fences: [] }))
  })

  it('has no tree growing through it', () => {
    const trees = { palms: [50, 60.3, 50, 75], leafy: [] }
    const planted = (one: Tile): number[] => {
      const { palms } = buildTile(one)
      return [60.3, 75].filter((y) =>
        palms.some((z, i) => i % 4 === 1 && palms[i - 1] === 50 && Math.abs(-z - y) < 0.01),
      )
    }
    expect(planted({ ...tile, trees })).toEqual([75])
    expect(planted({ ...tile, trees, fences: [] })).toEqual([60.3, 75])
  })
})
