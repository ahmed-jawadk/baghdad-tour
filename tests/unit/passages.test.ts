import { describe, expect, it } from 'vitest'
import { openAlong, openForPassages, type Corridor } from '../../data-pipeline/lib/passages.ts'
import { NUMBERS_PER_BOX } from '../../src/engine/city/build/box-writer.ts'
import { bridgeRailings } from '../../src/engine/city/build/railings.ts'
import { buildTile } from '../../src/engine/city/build/tile-build.ts'
import { buildRideData } from '../../src/engine/ride/ride-data.ts'
import { CityTerrain } from '../../src/engine/ride/terrain.ts'
import { NOTHING_PLANTED, decodeTile, encodeTile } from '../../src/shared/tile.ts'
import type { Building, RoadPiece, Tile } from '../../src/shared/tile.ts'
import { reversed } from '../../src/shared/outline.ts'
import { wrongTriangles } from './triangles.ts'

const box = (x0: number, y0: number, x1: number, y1: number): number[] => [
  ...[x0, y0, x1, y0],
  ...[x1, y1, x0, y1],
]
const road = (points: number[], more: Partial<RoadPiece> = {}): RoadPiece => ({
  ...{ kind: 'primary', oneway: false, bridge: false, tunnel: false, link: false },
  ...{ restricted: false, shops: 'none', level: 0, width: 10, name: null, points, heights: null },
  ...more,
})
const tile = (more: Partial<Tile>): Tile => ({
  ...{
    tx: 0,
    ty: 0,
    roads: [],
    areas: [],
    buildings: [],
    pavements: [],
    ...NOTHING_PLANTED,
    beyond: [],
    tracks: [],
  },
  ...more,
})
/** A road from south to north at x = 100. */
const corridor = (heights: number[] | null, half = 5.8): Corridor => ({
  shape: [
    [
      [100 - half, 0],
      [100 + half, 0],
      [100 + half, 200],
      [100 - half, 200],
      [100 - half, 0],
    ],
  ],
  points: [100, 0, 100, 200],
  heights,
})
/** An arch across this road, like the one on Al-Jumhuriya Bridge. */
const outline = [box(90, 99, 110, 102)]
const arch = (height: number, heights: number[] | null): Building => {
  const parts = openForPassages(outline, height, [corridor(heights)])
  if (!parts) throw new Error('the arch stayed closed')
  return {
    ...{ kind: 'generic', source: 'traced', style: 'modern', heightEstimated: false },
    ...{ landmark: false, name: null, height, rings: outline, parts },
  }
}

describe('a road through a building', () => {
  it('leaves two sides and a beam above the road', () => {
    const { parts = [] } = arch(11.5, [6, 6])
    expect(parts.map(({ foot }) => foot)).toEqual([0, 0, 10.6])
    expect(parts[2]?.rings.flat().filter((_, i) => i % 2 === 0)).toEqual(
      expect.arrayContaining([94.2, 105.8]),
    )
  })

  it('is open to the sky when the building is too low for a beam', () => {
    expect(arch(4.3, null).parts?.map(({ foot }) => foot)).toEqual([0, 0])
  })

  it('stays closed below a bridge, and where no road passes', () => {
    expect(openForPassages(outline, 4.3, [corridor([6, 6])])).toBeNull()
    expect(openForPassages([box(200, 99, 210, 102)], 9, [corridor(null)])).toBeNull()
  })

  it('survives the tile format', () => {
    const whole = tile({ buildings: [arch(11.5, [6, 6])] })
    expect(decodeTile(encodeTile(whole))).toEqual(whole)
  })

  it('shows every wall, roof and ceiling from the right side', () => {
    for (const building of [arch(11.5, null), arch(4.3, null)]) {
      const { buildings } = buildTile(tile({ buildings: [building] }))
      if (!buildings) throw new Error('nothing was built')
      expect(wrongTriangles(buildings)).toBe(0)
    }
  })

  it('lets the motorcycle through the middle, but not through the sides', () => {
    const ride = buildRideData(tile({ buildings: [arch(9, null)] }), [], [])
    const terrain = new CityTerrain(() => [ride])
    const touches = (x: number): boolean => terrain.touch(x, 99, 0.36, 0.2, 1.6, x, 90) !== null
    expect([96, 100, 104].map(touches)).toEqual([false, false, false])
    expect([92, 108].map(touches)).toEqual([true, true])
  })
})

describe('bridges above each other', () => {
  const line = [10, 50, 130, 50, 250, 50]
  const bridge = (level: number, height: number): RoadPiece =>
    road(line, { level, bridge: true, heights: [height, height, height] })

  it('stands beside the lower road and never in it', () => {
    const [lower, upper] = [bridge(1, 6), bridge(2, 12)]
    const { piers } = buildTile(tile({ roads: [lower, upper] }))
    const boxes = Array.from({ length: piers.length / NUMBERS_PER_BOX }, (_, i) => {
      const [x = 0, z = 0, , depth = 0, bottom = 0, height = 0] = piers.slice(i * NUMBERS_PER_BOX)
      return { x, across: Math.abs(-z - 50), depth, bottom, top: bottom + height }
    })
    const inTheWay = boxes.filter(
      ({ across, depth, bottom, top }) => across - depth / 2 < 5 && bottom < 8 && top > 6.3,
    )
    expect(inTheWay).toEqual([])
    // Two columns and a beam for each of the eight places, and eight piers below the lower deck.
    expect(boxes).toHaveLength(8 * 3 + 8)
  })

  it('keeps piers out of a street below, over their whole width', () => {
    // The street misses the middle of the bridge, but not the end of its wide piers.
    const street = road([10, 58, 250, 58])
    const { piers } = buildTile(tile({ roads: [bridge(1, 6), street] }))
    for (let i = 0; i < piers.length; i += NUMBERS_PER_BOX) {
      const [, z = 0, , depth = 0, bottom = 0] = piers.slice(i)
      if (bottom < 2) expect(-z + depth / 2).toBeLessThan(53)
    }
  })

  it('has no piers where a famous bridge hangs on cables, and keeps them beside that part', () => {
    const hanging: Building = {
      ...{ kind: 'monument', source: 'traced', style: 'modern', heightEstimated: false },
      ...{ landmark: true, name: null, height: 0, rings: [box(60, 40, 190, 60)] },
    }
    const middles = (buildings: Building[]): number[] => {
      const { piers } = buildTile(tile({ roads: [bridge(1, 6)], buildings }))
      return Array.from(
        { length: piers.length / NUMBERS_PER_BOX },
        (_, i) => piers[i * NUMBERS_PER_BOX] ?? 0,
      )
    }
    const all = middles([])
    expect(all.some((x) => x > 60 && x < 190)).toBe(true)
    expect(middles([hanging])).toEqual(all.filter((x) => x < 60 || x > 190))
  })

  it('opens a railing for a ramp that fits between two of its posts', () => {
    const main = road([0, 50, 100, 50], { level: 1, bridge: true, heights: [6, 6], width: 4 })
    // Wherever the narrow ramp begins, the railing may not cross it.
    for (let x = 40; x < 45; x += 0.25) {
      const ramp = road([x, 50, x, 20], { level: 1, bridge: true, heights: [6, 5], width: 2 })
      const across = bridgeRailings(main, [main, ramp])
        .filter(({ side }) => side < 0)
        .some(({ stops }) => (stops[0]?.x ?? 0) < x && (stops.at(-1)?.x ?? 0) > x)
      expect(across, `ramp at ${x}`).toBe(false)
    }
  })
})

describe('the wall of a walled site', () => {
  const rings = [box(0, 0, 50, 40), reversed(box(0.4, 0.4, 49.6, 39.6))]

  it('stays open where a famous place brings its own fence', () => {
    const parts = openAlong(rings, 3, [10, 0.2, 30, 0.2], 0.8)
    expect(parts).toHaveLength(1)
    const [{ rings: [outline = []] = [], foot, top } = { foot: -1, top: -1 }] = parts ?? []
    expect([foot, top]).toEqual([0, 3])
    const corners = Array.from({ length: outline.length / 2 }, (_, i) =>
      outline.slice(i * 2, i * 2 + 2),
    )
    // Nothing is left between the two ends of the line, and both ends are closed.
    expect(corners.some(([x = 0, y = 0]) => y < 1 && x > 10.01 && x < 29.99)).toBe(false)
    expect(corners.filter(([x = 0]) => x === 10 || x === 30)).toHaveLength(4)
  })

  it('stays closed when the fence belongs to another site', () => {
    expect(openAlong(rings, 3, [10, -60, 30, -60], 0.8)).toBeNull()
  })
})
