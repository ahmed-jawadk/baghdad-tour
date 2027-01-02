import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { MeshWriter, type MeshData } from '../../src/engine/city/build/mesh-writer.ts'
import { buildLandmark } from '../../src/engine/city/landmarks/build-landmark.ts'
import { addFence } from '../../src/engine/city/landmarks/kit/fence.ts'
import { addStepped, block, wallsFacing } from '../../src/engine/city/landmarks/kit/hall.ts'
import { Facade, facadesOf } from '../../src/engine/city/landmarks/kit/facade.ts'
import { addMinaret, type Minaret } from '../../src/engine/city/landmarks/kit/minaret.ts'
import { Shaper } from '../../src/engine/city/landmarks/kit/shaper.ts'
import { closing, smooth, tiles } from '../../src/engine/city/landmarks/kit/stuff.ts'
import { CityTerrain } from '../../src/engine/ride/terrain.ts'
import type { LandmarkSite } from '../../src/shared/landmarks.ts'
import { wrongTriangles } from './triangles.ts'

const PLAIN = smooth('#c0a080')

const heightsOf = ({ position }: MeshData): number[] => [...position.filter((_, i) => i % 3 === 1)]

describe('a Baghdadi minaret', () => {
  const stuff = {
    ...{ shaft: PLAIN, band: PLAIN, comb: PLAIN, shade: PLAIN, rail: PLAIN },
    ...{ collar: PLAIN, cap: PLAIN, finial: PLAIN },
  }
  const one: Minaret = {
    ...{ foot: 6, galleries: [{ comb: 14, floor: 16, rail: 17, radius: 2 }], radii: [1.3, 1.1] },
    ...{ neck: 20, cap: 20.6, tip: 22, band: 0.8, stuff },
  }
  const two: Minaret = {
    ...one,
    galleries: [
      { comb: 9, floor: 10, rail: 11, radius: 2.2 },
      { comb: 14, floor: 16, rail: 17, radius: 2 },
    ],
    radii: [1.5, 1.3, 1.1],
  }
  const build = (minaret: Minaret) => {
    const [main, near] = [new MeshWriter(0, 0), new MeshWriter(0, 0)]
    addMinaret(new Shaper(main, 0, 0, 0.4), new Shaper(near, 0, 0, 0.4), [3, 2], minaret)
    return { main: main.finish(), near: near.finish() }
  }

  it.each([
    ['one gallery', one],
    ['two galleries', two],
  ] as const)('can be seen from outside, with %s', (_, minaret) => {
    const { main, near } = build(minaret)
    expect(wrongTriangles(main)).toBe(0)
    expect(wrongTriangles(near)).toBe(0)
    const heights = heightsOf(main)
    expect(Math.min(...heights)).toBeCloseTo(6)
    // The rod on the cap is all that is higher than the tip.
    expect(Math.max(...heights)).toBeCloseTo(22 - 0.05 + 1.4)
  })

  it('has a pattern that closes around it, whatever its size', () => {
    for (const [radius, size] of [
      [1.3, 0.85],
      [2.1, 0.6],
      [0.1, 3],
    ] as const) {
      const stuff = closing(tiles('lozenges', '#2f9c98', size), radius)
      const [motifs] = stuff.detail(Math.PI * 2 * radius, 0, 0)
      expect(motifs).toBeGreaterThan(0.99)
      expect(motifs).toBeCloseTo(Math.round(motifs))
    }
    expect(closing(PLAIN, 2)).toBe(PLAIN)
  })

  it('has no gap between its pieces', () => {
    const heights = [...new Set(heightsOf(build(two).main))].sort((a, b) => a - b)
    for (const height of [9, 10, 14, 16, 20, 20.6])
      expect(heights.some((up) => Math.abs(up - height) < 0.03)).toBe(true)
  })
})

describe('the hall of an old mosque', () => {
  it('finds its walls from left to right, for somebody who stands before them', () => {
    const shaper = new Shaper(new MeshWriter(0, 0), 0, 0, 0)
    // A front in two pieces, with a step between them.
    const walls = facadesOf(shaper, [-5, 0, 0, 0, 0, 2, 5, 2, 5, -8, -5, -8])
    const fronts = wallsFacing(walls)
    expect(fronts).toHaveLength(2)
    expect(fronts.map((wall) => wall.place(wall.length / 2, 0, 0)[0])).toEqual([-2.5, 2.5])
    expect(wallsFacing(facadesOf(shaper, block(-3, -2, 3, 2)))[0]?.length).toBeCloseTo(6)
  })

  it('shows the stones on its edge from both sides', () => {
    const mesh = new MeshWriter(0, 0)
    addStepped(new Facade(new Shaper(mesh, 0, 0, 0), [0, 0], [6, 0]), 3, [0.6, 0.7], PLAIN)
    const data = mesh.finish()
    expect(wrongTriangles(data)).toBe(0)
    const facing = (way: number): number =>
      data.normal.filter((v, i) => i % 3 === 2 && Math.abs(v - way) < 0.01).length
    expect(facing(1)).toBe(facing(-1))
    expect(Math.max(...heightsOf(data))).toBeCloseTo(3.7)
  })
})

describe('an iron fence', () => {
  it('can be seen from both sides, and stops the motorcycle', () => {
    const [main, near, far] = [0, 1, 2].map(() => new MeshWriter(0, 0)) as [
      MeshWriter,
      MeshWriter,
      MeshWriter,
    ]
    const at = (mesh: MeshWriter): Shaper => new Shaper(mesh, 0, 0, 0)
    const solids = addFence(at(main), { near: at(near), far: at(far) }, [0, 0, 20, 0], {
      ...{ post: PLAIN, edge: PLAIN, bars: PLAIN },
    })
    for (const mesh of [main, near, far]) expect(wrongTriangles(mesh.finish())).toBe(0)
    expect(solids).toHaveLength(1)
    expect(solids[0]?.top).toBeGreaterThan(1.5)
  })
})

const MANIFEST = 'public/world/manifest.json'
const sites = existsSync(MANIFEST)
  ? (JSON.parse(
      readFileSync(
        `public/world/${(JSON.parse(readFileSync(MANIFEST, 'utf8')) as { build: string }).build}/landmarks.json`,
        'utf8',
      ),
    ) as LandmarkSite[])
  : []
const siteOf = (id: string): LandmarkSite => {
  const site = sites.find((s) => s.id === id)
  if (!site) throw new Error(`${id} is missing. Run npm run data:build -- --from tiles`)
  return site
}

describe.skipIf(sites.length === 0)('the old mosques of the centre', () => {
  it.each([
    ['wazir', 23.3],
    ['asifiya', 27.5],
    ['sarai', 27.2],
    ['ahmadiya', 27],
    ['muradiya', 22.4],
    ['azbak', 21.4],
  ] as const)('%s is as high as measured, and stops the motorcycle', (id, tip) => {
    const site = siteOf(id)
    const { main, footprints, ride } = buildLandmark(site, true)
    expect(Math.max(...footprints.heights)).toBeCloseTo(tip, 1)
    expect(Math.max(...heightsOf(main))).toBeLessThan(tip + 2.5)
    const terrain = new CityTerrain(() => [ride])
    // From far outside to the middle there has to be a wall.
    const steps = Array.from({ length: 240 }, (_, i) => 60 - i * 0.25)
    const blocked = steps.some(
      (away) =>
        terrain.touch(site.x + away, site.y, 0.36, 0.3, 1.5, site.x + away + 0.3, site.y) !== null,
    )
    expect(blocked).toBe(true)
  })

  it('lets you ride below the shelter at جامع الوزير', () => {
    const { ride } = buildLandmark(siteOf('wazir'), false)
    const terrain = new CityTerrain(() => [ride])
    expect(terrain.touch(-1841.9, 1257.4, 0.36, 0.3, 1.5, -1842.5, 1257)).toBeNull()
    expect(terrain.touch(-1833, 1269.7, 0.36, 0.3, 1.5, -1832, 1270.5)).toBeNull()
  })
})
