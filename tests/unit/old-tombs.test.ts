import { describe, expect, it } from 'vitest'
import { MeshWriter, type MeshData } from '../../src/engine/city/build/mesh-writer.ts'
import { addGraves, addTombHouse } from '../../src/engine/city/landmarks/kit/graves.ts'
import { addNicheCone, type NicheRow } from '../../src/engine/city/landmarks/kit/niche-cone.ts'
import { addLowWall } from '../../src/engine/city/landmarks/kit/rampart.ts'
import { Shaper } from '../../src/engine/city/landmarks/kit/shaper.ts'
import { smooth } from '../../src/engine/city/landmarks/kit/stuff.ts'
import { distanceToLine, insideRing } from '../../src/engine/world/geometry.ts'
import { wrongTriangles } from './triangles.ts'

const PLAIN = smooth('#c0a080')

/** Corners as metres to the right, up and to the front of a model in the middle of the world. */
const cornersOf = ({ position }: MeshData): [x: number, up: number, y: number][] =>
  Array.from({ length: position.length / 3 }, (_, i) => [
    position[i * 3] ?? 0,
    position[i * 3 + 1] ?? 0,
    position[i * 3 + 2] ?? 0,
  ])

describe('the cone of niches', () => {
  const rows: readonly NicheRow[] = [
    { high: 1.5, radius: 3, around: 16 },
    { high: 1.2, radius: 2.4, around: 16, tips: 8 },
    { high: 1, radius: 1.5, around: 8 },
  ]
  const build = (round: number) => {
    const [mesh, near] = [new MeshWriter(0, 0), new MeshWriter(0, 0)]
    const top = addNicheCone(new Shaper(mesh, 0, 0, 0.3), new Shaper(near, 0, 0, 0.3), [0, 0, 8], {
      rows,
      stuff: PLAIN,
      round,
      arched: 0.4,
      holes: PLAIN,
    })
    return { top, main: mesh.finish(), near: near.finish() }
  }

  it.each([0.15, 0.42])('can be seen from outside, with niches as round as %s', (round) => {
    const { main, near } = build(round)
    expect(wrongTriangles(main)).toBe(0)
    expect(wrongTriangles(near)).toBe(0)
  })

  it('is as high as its rows, and never wider than the lowest one', () => {
    const { top, main } = build(0.42)
    expect(top).toBeCloseTo(8 + 1.5 + 1.2 + 1)
    const corners = cornersOf(main)
    expect(Math.max(...corners.map(([, up]) => up))).toBeLessThanOrEqual(top + 0.01)
    // A niche is a little wider in its corners than in its middle.
    expect(Math.max(...corners.map(([x, , y]) => Math.hypot(x, y)))).toBeLessThan(3.05)
  })

  it('has no gap between two rows', () => {
    const corners = cornersOf(build(0.42).main)
    const outside = (from: number, to: number): number =>
      Math.min(
        ...corners.filter(([, up]) => up >= from && up <= to).map(([x, , y]) => Math.hypot(x, y)),
      )
    // The head of the first row ends behind the front of the second one.
    expect(outside(9.45, 9.51)).toBeLessThan(2.4)
  })
})

describe('graves', () => {
  const ring = [-20, 15, 20, 15, 20, -15, -20, -15]
  const wall = [-5, 5, 5, 5, 5, -5, -5, -5]
  const field = { ring, around: [wall], gap: 1.4, full: 0.8, seed: 7 }

  it('lie inside their ground, and never in a wall or a path', () => {
    const mesh = new MeshWriter(0, 0)
    const shaper = new Shaper(mesh, 0, 0, 0.5)
    const graves = addGraves(shaper, field)
    expect(graves.length).toBeGreaterThan(60)
    expect(wrongTriangles(mesh.finish())).toBe(0)
    for (const { ring: grave } of graves) {
      const own = shaper.localRing(grave)
      const [x, y] = [0, 1].map(
        (axis) => own.filter((_, i) => i % 2 === axis).reduce((a, b) => a + b, 0) / 4,
      ) as [number, number]
      expect(insideRing(x, y, ring)).toBe(true)
      expect(insideRing(x, y, wall)).toBe(false)
      expect(distanceToLine(x, y, [...wall, ...wall.slice(0, 2)])).toBeGreaterThan(1.39)
    }
  })

  it('all lie in the same direction on the map, whichever way the model is turned', () => {
    for (const turn of [0, 0.8, -2]) {
      const [grave] = addGraves(new Shaper(new MeshWriter(0, 0), 0, 0, turn), field)
      const [ax = 0, ay = 0, bx = 0, by = 0] = grave?.ring ?? []
      const east = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI
      // Across the direction of prayer: 110 degrees from north is 20 degrees south of east.
      expect(Math.abs(Math.abs(((east + 20 + 360) % 180) - 90) - 90)).toBeLessThan(5)
    }
  })

  it('has houses with a dome above them', () => {
    const mesh = new MeshWriter(0, 0)
    const solid = addTombHouse(new Shaper(mesh, 0, 0, 0.2), [0, 0, 6, 0, 6, 5, 0, 5])
    const data = mesh.finish()
    expect(wrongTriangles(data)).toBe(0)
    expect(Math.max(...cornersOf(data).map(([, up]) => up))).toBeGreaterThan(solid.top + 0.5)
  })
})

it('puts a low wall along a line, with the same thickness on both sides', () => {
  const mesh = new MeshWriter(0, 0)
  const wall = { high: 1, thick: 0.4, stuff: PLAIN, edge: PLAIN }
  const solids = addLowWall(new Shaper(mesh, 0, 0, 0), { ...wall, line: [0, 0, 10, 0, 10, 6] })
  expect(solids).toHaveLength(2)
  expect(wrongTriangles(mesh.finish())).toBe(0)
  for (const [x, y] of [
    [5, 0.15],
    [5, -0.15],
  ] as const)
    expect(insideRing(x, y, solids[0]?.ring ?? [])).toBe(true)
  expect(insideRing(5, 0.25, solids[0]?.ring ?? [])).toBe(false)
})
