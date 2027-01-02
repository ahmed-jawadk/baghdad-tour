import { describe, expect, it } from 'vitest'
import { NEW_CONCRETE } from '../../src/config/new-concrete.ts'
import { NUMBERS_PER_BOX } from '../../src/engine/city/build/box-writer.ts'
import { rgb, SURFACES, type MeshData } from '../../src/engine/city/build/mesh-writer.ts'
import { placesAlong } from '../../src/engine/city/build/new-concrete.ts'
import { RAILING } from '../../src/engine/city/build/railings.ts'
import { ribbon } from '../../src/engine/city/build/ribbon.ts'
import { buildTile } from '../../src/engine/city/build/tile-build.ts'
import { NOTHING_PLANTED, type RoadPiece, type Tile } from '../../src/shared/tile.ts'
import { wrongTriangles } from './triangles.ts'

const road = (points: number[], more: Partial<RoadPiece> = {}): RoadPiece => ({
  ...{ kind: 'primary', oneway: true, bridge: false, tunnel: false, link: false },
  ...{ restricted: false, shops: 'none', level: 0, width: 10, name: null, points, heights: null },
  ...more,
})
const tile = (roads: RoadPiece[]): Tile => ({
  ...{ tx: 0, ty: 0, roads, areas: [], buildings: [], pavements: [] },
  ...NOTHING_PLANTED,
  ...{ beyond: [], tracks: [] },
})

const flyover = { level: 1, bridge: true, heights: [7, 7], finish: 'pale' } as const
/** Two directions with 5 m of air between their decks. */
const [there, back] = [road([10, 50, 250, 50], flyover), road([250, 65.7, 10, 65.7], flyover)]

interface Place {
  readonly x: number
  readonly y: number
  readonly up: number
}
const cornersOf = (mesh: MeshData | null, hex?: string): Place[] => {
  if (!mesh) return []
  const wanted = hex ? rgb(hex).join() : null
  return Array.from({ length: mesh.position.length / 3 }, (_, i) => i)
    .filter((i) => !wanted || [...mesh.colour.slice(i * 4, i * 4 + 3)].join() === wanted)
    .map((i) => ({
      x: mesh.position[i * 3] ?? 0,
      y: -(mesh.position[i * 3 + 2] ?? 0),
      up: mesh.position[i * 3 + 1] ?? 0,
    }))
}

describe('the flyover of ساحة النسور', () => {
  it('closes the gap between both directions, and nowhere else', () => {
    const between = ({ y }: Place): boolean => y > 55.5 && y < 60.2
    const top = (mesh: MeshData | null): Place[] =>
      cornersOf(mesh).filter((p) => between(p) && Math.abs(p.up - 7 - RAILING) < 0.01)
    expect(top(buildTile(tile([there, back])).buildings).length).toBeGreaterThan(8)
    expect(top(buildTile(tile([there])).buildings)).toHaveLength(0)
    // A ramp that leads the same way comes closer and closer. It gets no lid.
    const ramp = road([10, 65.7, 250, 65.7], flyover)
    expect(top(buildTile(tile([there, ramp])).buildings)).toHaveLength(0)
  })

  it('has one row of lamps for both directions, and all shapes are closed', () => {
    const { buildings } = buildTile(tile([there, back]))
    if (!buildings) throw new Error('nothing was built')
    expect(wrongTriangles(buildings)).toBe(0)
    const feet = cornersOf(buildings, NEW_CONCRETE.lamp.colour).filter(
      ({ up }) => Math.abs(up - 7 - RAILING) < 0.01,
    )
    const lamps = new Set(feet.map(({ x }) => Math.round(x)))
    expect(lamps.size).toBe(8)
    for (const { y } of feet) expect(y).toBeCloseTo(57.85, 0)
  })

  it('stands on piers that both directions have in the same row, and never in a street', () => {
    const rows = (roads: RoadPiece[]): number[] => {
      const { piers } = buildTile(tile(roads))
      return Array.from({ length: piers.length / NUMBERS_PER_BOX }, (_, i) =>
        Math.round(piers[i * NUMBERS_PER_BOX] ?? 0),
      )
    }
    const count = new Map<number, number>()
    for (const x of rows([there, back])) count.set(x, (count.get(x) ?? 0) + 1)
    expect([...count.keys()]).toHaveLength(8)
    expect([...count.values()].every((n) => n === 2)).toBe(true)
    const street = road([120, 0, 120, 120], { width: 12 })
    expect(rows([there, back, street]).every((x) => Math.abs(x - 120) > 6)).toBe(true)
  })

  it('has no trees below its middle, because they would grow through it', () => {
    const planted = { trees: { palms: [100, 58, 100, 90], leafy: [] } }
    const palmsBelow = (roads: RoadPiece[]): number =>
      [...buildTile({ ...tile(roads), ...planted }).palms].filter(
        (value, i) => i % 4 === 1 && Math.abs(-value - 58) < 1,
      ).length
    expect(palmsBelow([there])).toBe(1)
    expect(palmsBelow([there, back])).toBe(0)
  })

  it('counts its places on the map, so that two halves of a road agree', () => {
    const at = (points: number[]): number[] =>
      placesAlong(ribbon(points, null), 30, 0).map(({ x }) => Math.round(x))
    expect(at([10, 50, 250, 50])).toEqual([30, 60, 90, 120, 150, 180, 210, 240])
    expect([...at([10, 50, 130, 50]), ...at([130, 50, 250, 50])]).toEqual(at([10, 50, 250, 50]))
    expect(at([250, 50, 10, 50])).toEqual(at([10, 50, 250, 50]))
  })
})

describe('the underpasses of ساحة النسور', () => {
  const ramp = (finish?: RoadPiece['finish']): MeshData => {
    const { sunken } = buildTile(
      tile([
        road([20, 50, 60, 50, 100, 50], { heights: [0, -3, -5.5], ...(finish && { finish }) }),
      ]),
    )
    if (!sunken?.walls) throw new Error('nothing was built')
    return sunken.walls
  }

  it('paints waves on an open ramp, which grow with the wall and stay below its top', () => {
    const walls = ramp('waves')
    expect(wrongTriangles(walls)).toBe(0)
    const teal = cornersOf(walls, NEW_CONCRETE.waves.teal)
    expect(teal.length).toBeGreaterThan(50)
    expect(Math.max(...teal.map(({ up }) => up))).toBeLessThan(-1)
    // Near the street the wall is too low for a wave.
    expect(Math.min(...teal.map(({ x }) => x))).toBeGreaterThan(30)
  })

  it('has light along the top of high walls, and kerbs in two colours', () => {
    for (const finish of ['pale', 'waves'] as const) {
      const walls = ramp(finish)
      const glows = [...walls.colour].some((c, i) => i % 4 === 3 && SURFACES[c] === 'glow')
      expect(glows).toBe(true)
      for (const hex of NEW_CONCRETE.kerb.colours)
        expect(cornersOf(walls, hex).length).toBeGreaterThan(50)
    }
  })

  it('changes nothing at all other underpasses', () => {
    const walls = ramp()
    for (const hex of [NEW_CONCRETE.colour, NEW_CONCRETE.waves.dark, ...NEW_CONCRETE.kerb.colours])
      expect(cornersOf(walls, hex)).toHaveLength(0)
  })
})
