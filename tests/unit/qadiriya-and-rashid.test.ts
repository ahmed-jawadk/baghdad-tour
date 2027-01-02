import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { MeshWriter } from '../../src/engine/city/build/mesh-writer.ts'
import { buildLandmark } from '../../src/engine/city/landmarks/build-landmark.ts'
import { straightCorner } from '../../src/engine/city/landmarks/kit/outlines.ts'
import { addRoundWall } from '../../src/engine/city/landmarks/kit/round-wall.ts'
import { Shaper } from '../../src/engine/city/landmarks/kit/shaper.ts'
import { smooth } from '../../src/engine/city/landmarks/kit/stuff.ts'
import { CityTerrain } from '../../src/engine/ride/terrain.ts'
import type { LandmarkSite } from '../../src/shared/landmarks.ts'
import { wrongTriangles } from './triangles.ts'

const PLAIN = smooth('#c0a080')

describe('a round wall with windows', () => {
  const build = (gaps: readonly (readonly [number, number])[]) => {
    const mesh = new MeshWriter(0, 0)
    addRoundWall(new Shaper(mesh, 0, 0, 0), [0, 0], {
      ...{ radius: 8, foot: 0, top: 6, from: 0, sweep: Math.PI, deep: 0.4 },
      ...{ rows: [{ sill: 2, head: 4, gaps }], stuff: PLAIN, glass: PLAIN },
    })
    return mesh.finish()
  }

  it('can be seen from outside, with and without windows', () => {
    expect(wrongTriangles(build([]))).toBe(0)
    expect(
      wrongTriangles(
        build([
          [0.5, 0.9],
          [1.4, 2],
        ]),
      ),
    ).toBe(0)
  })

  it('sets the glass back into the wall', () => {
    const { position } = build([[0.5, 0.9]])
    const reaches = Array.from({ length: position.length / 3 }, (_, i) =>
      Math.hypot(position[i * 3] ?? 0, position[i * 3 + 2] ?? 0),
    )
    expect(Math.min(...reaches)).toBeCloseTo(7.6, 1)
    expect(Math.max(...reaches)).toBeCloseTo(8, 1)
  })
})

describe('a cut corner', () => {
  it('becomes one wall when the map draws it as two', () => {
    const ring = [0, 0, 10, 0, 12, 1, 13, 3, 13, 12, 0, 12]
    expect(straightCorner(ring)).toEqual([0, 0, 10, 0, 13, 3, 13, 12, 0, 12])
  })
})

const MANIFEST = 'public/world/manifest.json'
const sites = ((): LandmarkSite[] => {
  if (!existsSync(MANIFEST)) return []
  const { build } = JSON.parse(readFileSync(MANIFEST, 'utf8')) as { build: string }
  return JSON.parse(readFileSync(`public/world/${build}/landmarks.json`, 'utf8')) as LandmarkSite[]
})()
const siteOf = (id: string): LandmarkSite => {
  const site = sites.find((s) => s.id === id)
  if (!site) throw new Error(`${id} is missing. Run npm run data:build -- --from tiles`)
  return site
}

describe.skipIf(sites.length === 0)(
  'الحضرة القادرية, الخلاني, النوبختي, and three buildings of the centre',
  () => {
    it.each([
      ['qadiriya', 45.4],
      ['khilani-mosque', 20.6],
      ['nawbakhti', 21.5],
      ['zahawi', 10],
      ['abboud', 29],
      ['marjan-building', 20.4],
    ] as const)('%s is as high as measured', (id, tip) => {
      const { footprints, main } = buildLandmark(siteOf(id), true)
      expect(Math.max(...footprints.heights)).toBeCloseTo(tip, 1)
      expect(wrongTriangles(main)).toBe(0)
    })

    it('lets nobody ride into the courtyard of الحضرة القادرية', () => {
      const { ride } = buildLandmark(siteOf('qadiriya'), false)
      const terrain = new CityTerrain(() => [ride])
      const step = 0.5
      const start = [-20, 1010] as const
      const seen = new Set(['0,0'])
      const open: [number, number][] = [[0, 0]]
      let escaped: [number, number] | null = null
      for (let next = open.pop(); next && !escaped; next = open.pop()) {
        const [i, k] = next
        const [x, y] = [start[0] + i * step, start[1] + k * step]
        for (const [di, dk] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ] as const) {
          const key = `${i + di},${k + dk}`
          if (seen.has(key)) continue
          seen.add(key)
          const [nx, ny] = [x + di * step, y + dk * step]
          if (terrain.touch(nx, ny, 0.36, 0.3, 1.5, x, y)) continue
          if (Math.hypot(nx - start[0], ny - start[1]) > 130) escaped = [nx, ny]
          open.push([i + di, k + dk])
        }
      }
      expect(escaped).toBeNull()
      // It is a real courtyard and not one closed corner of it.
      expect(seen.size * step * step).toBeGreaterThan(4000)
    })
  },
)
