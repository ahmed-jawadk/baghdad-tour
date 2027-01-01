import { describe, expect, it } from 'vitest'
import { besideRoads, lampAt } from '../../data-pipeline/steps/street-things.ts'
import { LAYERS } from '../../src/config/city.ts'
import { buildTile } from '../../src/engine/city/build/tile-build.ts'
import { CityTerrain } from '../../src/engine/ride/terrain.ts'
import { cutsAcross } from '../../src/engine/world/medians.ts'
import { plantMapped, plantMedians, plantTrees } from '../../src/engine/world/planting.ts'
import { blocksOf } from '../../src/shared/blocks.ts'
import { NOTHING_PLANTED, type Building, type RoadPiece, type Tile } from '../../src/shared/tile.ts'

const road = (points: number[], more: Partial<RoadPiece> = {}): RoadPiece => ({
  ...{ kind: 'primary', oneway: true, bridge: false, tunnel: false, link: false },
  ...{ restricted: false, shops: 'none', level: 0, width: 10, name: null, points, heights: null },
  ...more,
})
/** Two directions of a street, 10 m wide each, with a strip of 6 m between them. */
const STREET = [road([250, 100, 5, 100]), road([5, 116, 250, 116])]
const STRIP = [[10, 105, 240, 105, 240, 111, 10, 111]]
const tile = (parts: Partial<Tile>): Tile => ({
  ...{ tx: 0, ty: 0, roads: [], areas: [], buildings: [], pavements: [], ...NOTHING_PLANTED },
  ...{ beyond: [], tracks: [] },
  ...parts,
})
const main = (points: number[]) => ({ rank: 'main', width: 10, points }) as const

describe('the strip between two directions of a street', () => {
  it('is cut from kerb to kerb', () => {
    const cuts = cutsAcross(STRIP, 8)
    expect(cuts.length).toBeGreaterThan(27)
    for (const { width, ay, by } of cuts) {
      expect(width).toBeCloseTo(6)
      expect([ay, by].sort()).toEqual([105, 111])
    }
  })

  it('has a row of trees in its middle, mostly palms', () => {
    const trees = plantMedians(tile({ medians: [STRIP] }))
    expect(trees.length).toBeGreaterThan(18)
    for (const { y } of trees) expect(y).toBeCloseTo(108)
    expect(trees.filter((t) => t.palm).length).toBeGreaterThan(trees.length / 2)
  })

  it('carries the motorcycle on its kerb, and the street stays flat', () => {
    const { ride } = buildTile(tile({ roads: STREET, medians: [STRIP] }))
    const terrain = new CityTerrain(() => [ride])
    for (const y of [106, 108, 110])
      expect(terrain.footing(120.3, y, 0.2)).toEqual({ height: LAYERS.pavement, on: 'pavement' })
    expect(terrain.footing(120.3, 100, 0.1).on).toBe('road')
  })
})

describe('trees and lamps from the map', () => {
  it('leaves things beside the street where they are', () => {
    expect(besideRoads({ x: 50, y: 9 }, [main([0, 0, 100, 0])])).toEqual({ x: 50, y: 9 })
  })

  it('moves a tree from the asphalt to its edge', () => {
    const moved = besideRoads({ x: 50, y: 4 }, [main([0, 0, 100, 0])])
    expect(moved?.x).toBeCloseTo(50)
    expect(moved?.y).toBeCloseTo(5.55)
  })

  it('leaves out a tree in the middle of the asphalt, or between two lanes without room', () => {
    expect(besideRoads({ x: 50, y: 1 }, [main([0, 0, 100, 0])])).toBeNull()
    const lanes = [main([0, 0, 100, 0]), main([100, 10, 0, 10])]
    expect(besideRoads({ x: 50, y: 4.9 }, lanes)).toBeNull()
  })

  it('points a lamp at its street, and to both sides between two lanes', () => {
    const beside = lampAt({ x: 50, y: 7 }, [main([0, 0, 100, 0])])
    expect(beside.turn).toBeCloseTo(-Math.PI / 2)
    expect(beside.double).toBe(false)
    const between = lampAt({ x: 50, y: 8 }, [main([0, 0, 100, 0]), main([100, 16, 0, 16])])
    expect(between.double).toBe(true)
    expect(between.height).toBeGreaterThan(beside.height - 0.1)
  })

  it('plants every tree from the map, and none of ours beside it', () => {
    const park = { kind: 'park', name: null, rings: [[0, 0, 200, 0, 200, 200, 0, 200]] } as const
    const trees = { palms: [100, 100], leafy: [60, 60] }
    const known = plantMapped(tile({ trees }))
    expect(known.map(({ x, palm }) => [x, palm])).toEqual([
      [100, true],
      [60, false],
    ])
    for (const { x, y } of plantTrees(tile({ areas: [park], trees })))
      for (const tree of known) expect(Math.hypot(tree.x - x, tree.y - y)).toBeGreaterThan(6)
  })
})

describe('a building that the map draws in detail', () => {
  const square = (size: number): number[] => [
    50,
    50,
    50 + size,
    50,
    50 + size,
    50 + size,
    50,
    50 + size,
  ]
  const tower: Building = {
    ...{ kind: 'hotel', source: 'traced', style: 'modern', height: 120, heightEstimated: false },
    ...{ landmark: false, name: null, rings: [square(40)] },
    parts: [
      { foot: 0, top: 14, rings: [square(40)] },
      { foot: 14, top: 120, rings: [square(20)] },
    ],
  }

  it('is a low base with a tower on it, and not one huge block', () => {
    expect(blocksOf(tower).map(({ height, rings }) => [height, rings[0]?.[2]])).toEqual([
      [14, 90],
      [120, 70],
    ])
    const { buildings } = buildTile(tile({ buildings: [tower] }))
    const { position } = buildings ?? { position: new Float32Array() }
    const high = Array.from({ length: position.length / 3 }, (_, i) => i * 3).filter(
      (i) => (position[i + 1] ?? 0) > 15,
    )
    expect(high.length).toBeGreaterThan(0)
    for (const i of high) expect(position[i]).toBeLessThanOrEqual(70.01)
  })

  it('stays one block when all parts are equally high', () => {
    const arch = { ...tower, parts: tower.parts?.map((part) => ({ ...part, top: 120 })) }
    expect(blocksOf(arch)).toEqual([arch])
  })
})
