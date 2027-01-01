import { describe, expect, it } from 'vitest'
import { BIKE } from '../../src/config/ride.ts'
import { CEMETERY } from '../../src/config/cemetery.ts'
import { layOutGraves, outlineOfGrave } from '../../src/engine/city/build/graves.ts'
import { buildRide, buildTile } from '../../src/engine/city/build/tile-build.ts'
import { NUMBERS_PER_BOX } from '../../src/engine/city/build/box-writer.ts'
import { CityTerrain } from '../../src/engine/ride/terrain.ts'
import { distanceToLine } from '../../src/engine/world/geometry.ts'
import { plantTrees } from '../../src/engine/world/planting.ts'
import { decodeTile, encodeTile, NOTHING_PLANTED, type Tile } from '../../src/shared/tile.ts'

const square = (x: number, y: number, size: number): number[] => [
  ...[x, y, x + size, y],
  ...[x + size, y + size, x, y + size],
]
const tile = (more: Partial<Tile> = {}): Tile => ({
  ...{ tx: 0, ty: 0, roads: [], buildings: [], pavements: [], beyond: [], tracks: [] },
  ...NOTHING_PLANTED,
  areas: [{ kind: 'cemetery', name: null, rings: [square(20, 20, 120)] }],
  ...more,
})
const way: Tile['roads'][number] = {
  ...{ kind: 'service', oneway: false, bridge: false, tunnel: false, link: false },
  ...{ restricted: false, shops: 'none', level: 0, width: 4, name: null, heights: null },
  points: [0, 80, 256, 80],
}
const mosque: Tile['buildings'][number] = {
  ...{ kind: 'monument', source: 'traced', style: 'modern', height: 0, heightEstimated: false },
  ...{ landmark: true, name: null, rings: [square(90, 30, 30)] },
}

describe('a cemetery', () => {
  it('survives the tile file', () => {
    expect(decodeTile(encodeTile(tile())).areas[0]?.kind).toBe('cemetery')
  })

  it('is full of graves, and only inside its ground', () => {
    const graves = layOutGraves(tile(), [], [])
    const each = (CEMETERY.along * CEMETERY.across) / CEMETERY.full
    expect(graves.length / ((120 * 120) / each)).toBeCloseTo(1, 1)
    for (const { x, y } of graves) {
      expect(Math.min(x, y)).toBeGreaterThan(20)
      expect(Math.max(x, y)).toBeLessThan(140)
    }
    expect(layOutGraves(tile({ areas: [] }), [], [])).toHaveLength(0)
  })

  it('leaves streets, famous places and trees free', () => {
    const city = tile({ roads: [way], buildings: [mosque] })
    const trees = plantTrees(city)
    expect(trees.length).toBeGreaterThan(3)
    const graves = layOutGraves(city, city.roads, trees)
    expect(graves.length).toBeGreaterThan(1000)
    for (const grave of graves) {
      const ring = outlineOfGrave(grave)
      for (let i = 0; i < ring.length; i += 2) {
        const [x, y] = [ring[i] ?? 0, ring[i + 1] ?? 0]
        expect(distanceToLine(x, y, way.points)).toBeGreaterThan(way.width / 2)
        expect(x > 90 && x < 120 && y > 30 && y < 60).toBe(false)
      }
      for (const tree of trees)
        expect(Math.hypot(tree.x - grave.x, tree.y - grave.y)).toBeGreaterThanOrEqual(1.5)
    }
  })

  it('goes on across the border of a tile', () => {
    const ground = { kind: 'cemetery', name: null, rings: [square(200, 20, 100)] } as const
    const [whole, half] = [ground, { ...ground, rings: [[200, 20, 256, 20, 256, 120, 200, 120]] }]
    const key = ({ x, y }: { x: number; y: number }): string => `${x.toFixed(3)} ${y.toFixed(3)}`
    const all = new Set(layOutGraves(tile({ areas: [whole] }), [], []).map(key))
    const part = layOutGraves(tile({ areas: [half] }), [], [])
    expect(part.length).toBeGreaterThan(500)
    expect(part.every((grave) => all.has(key(grave)))).toBe(true)
  })

  it('stops the motorcycle at its first row', () => {
    const ride = buildRide(tile({ roads: [way] }))
    const terrain = new CityTerrain(() => [ride])
    const free = (x: number, y: number): boolean =>
      terrain.touch(x, y, BIKE.halfWidth, 0.3, 1.5, x, y) === null
    for (let x = 30; x < 130; x += 0.25) {
      expect(free(x, 80)).toBe(true)
    }
    // Nobody gets through the gaps: from the street, flood everything that the bike can reach.
    const step = 0.2
    const seen = new Set<string>(['0 0'])
    const queue: [number, number][] = [[0, 0]]
    let deepest = 0
    while (queue.length > 0) {
      const [i, j] = queue.pop() ?? [0, 0]
      deepest = Math.max(deepest, j * step)
      for (const [di, dj] of [
        [1, 0],
        [-1, 0],
        [0, 1],
      ] as const) {
        const [a, b] = [i + di, j + dj]
        const key = `${a} ${b}`
        if (seen.has(key) || Math.abs(a * step) > 25 || b * step > 40) continue
        if (!free(80 + a * step, 80 + b * step)) continue
        seen.add(key)
        queue.push([a, b])
      }
    }
    expect(deepest).toBeLessThan(16)
  })

  it('needs one box for each grave in the near city, and more only close to you', () => {
    const { boxes, fine } = buildTile(tile())
    const graves = layOutGraves(tile(), [], plantTrees(tile()))
    expect(boxes.length / NUMBERS_PER_BOX).toBe(graves.length)
    expect(fine.length / NUMBERS_PER_BOX).toBeGreaterThan(graves.length)
  })
})
