import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { LATTICES } from '../../src/engine/city/build/lattices.ts'
import { MeshWriter, type MeshData } from '../../src/engine/city/build/mesh-writer.ts'
import { buildLandmark } from '../../src/engine/city/landmarks/build-landmark.ts'
import { addGable } from '../../src/engine/city/landmarks/kit/gable.ts'
import { Shaper } from '../../src/engine/city/landmarks/kit/shaper.ts'
import { smooth } from '../../src/engine/city/landmarks/kit/stuff.ts'
import { addFan, addJet } from '../../src/engine/city/landmarks/kit/water-jets.ts'
import { CityTerrain } from '../../src/engine/ride/terrain.ts'
import { decodeTile, tileIndex, tileKey } from '../../src/shared/tile.ts'
import type { LandmarkSite } from '../../src/shared/landmarks.ts'
import { wrongTriangles } from './triangles.ts'
import { gunzipSync } from 'node:zlib'

const PLAIN = smooth('#c0a080')
const heightsOf = ({ position }: MeshData): number[] => [...position.filter((_, i) => i % 3 === 1)]

describe('a roof with two slopes', () => {
  const mesh = new MeshWriter(0, 0)
  addGable(new Shaper(mesh, 0, 0, 0.3), {
    ...{ wide: [-4, 4], deep: [-6, 6], foot: 0, eaves: 5, ridge: 8 },
    ...{ wall: PLAIN, roof: PLAIN, trim: PLAIN },
  })
  const data = mesh.finish()

  it('can be seen from outside and is as high as asked', () => {
    expect(wrongTriangles(data)).toBe(0)
    expect(Math.max(...heightsOf(data))).toBeCloseTo(8)
  })

  it('looks upwards with both slopes', () => {
    const ups = data.normal.filter((v, i) => i % 4 === 1 && v > 60)
    expect(ups).toHaveLength(8)
  })
})

describe('the water of a fountain', () => {
  const mesh = new MeshWriter(0, 0)
  const shaper = new Shaper(mesh, 0, 0, 0)
  addJet(shaper, [0, 0, 0.3], 6)
  addFan(shaper, [20, 0, 0.3], { high: 5, wide: 6, count: 9, turn: 0 })
  const data = mesh.finish()

  it('is drawn by the shader as running drops, which fade from the pipe to the mist', () => {
    const kinds = new Set(data.detail.filter((_, i) => i % 4 === 2))
    expect([...kinds]).toEqual([LATTICES.indexOf('spray')])
    const shares = data.detail.filter((_, i) => i % 4 === 3)
    expect(Math.min(...shares)).toBeCloseTo(0)
    expect(Math.max(...shares)).toBeLessThanOrEqual(1.001)
  })

  it('falls back to the height of the water', () => {
    expect(Math.max(...heightsOf(data))).toBeCloseTo(6.3, 1)
    expect(Math.min(...heightsOf(data))).toBeGreaterThan(0)
  })
})

const MANIFEST = 'public/world/manifest.json'
const world = existsSync(MANIFEST)
  ? `public/world/${(JSON.parse(readFileSync(MANIFEST, 'utf8')) as { build: string }).build}/`
  : null
const sites = world
  ? (JSON.parse(readFileSync(`${world}landmarks.json`, 'utf8')) as LandmarkSite[])
  : []
const siteOf = (id: string): LandmarkSite => {
  const site = sites.find((s) => s.id === id)
  if (!site) throw new Error(`${id} is missing. Run npm run data:build -- --from tiles`)
  return site
}

describe.skipIf(sites.length === 0)('from الخلاني to الفردوس', () => {
  it.each([
    ['armenian-church', 29],
    ['latin-church', 26],
    ['industries', 39.5],
    ['khilani', 9.7],
    ['ramadan-mosque', 41.5],
    ['ishtar', 99],
    ['palestine', 65],
    // The flagpole in front. The building itself ends at 19 m.
    ['national-theatre', 22],
  ] as const)('%s is as high as measured', (id, tip) => {
    const { footprints, main } = buildLandmark(siteOf(id), true)
    expect(Math.max(...footprints.heights)).toBeCloseTo(tip, 1)
    expect(wrongTriangles(main)).toBe(0)
  })

  it('has 18 palms on ساحة الفردوس, one for each governorate, and none stands in the water', () => {
    const { x, y, shapes } = siteOf('firdos')
    const palms: number[][] = []
    for (const tx of [-1, 0, 1])
      for (const ty of [-1, 0, 1]) {
        const key = tileKey(tileIndex(x) + tx, tileIndex(y) + ty)
        const file = `${world ?? ''}tiles/${key}.bin`
        if (!existsSync(file)) continue
        const { trees } = decodeTile(new Uint8Array(gunzipSync(readFileSync(file))))
        for (let i = 0; i < trees.palms.length; i += 2) {
          const place = [trees.palms[i] ?? 0, trees.palms[i + 1] ?? 0]
          if (Math.hypot((place[0] ?? 0) - x, (place[1] ?? 0) - y) < 40) palms.push(place)
        }
      }
    expect(palms).toHaveLength(18)
    const pool = shapes[1]?.[0] ?? []
    const inside = ([px = 0, py = 0]: number[]): boolean => {
      let odd = false
      for (let i = 0, k = pool.length - 2; i < pool.length; k = i, i += 2) {
        const [ax = 0, ay = 0, bx = 0, by = 0] = [pool[i], pool[i + 1], pool[k], pool[k + 1]]
        if (ay > py !== by > py && px < ((bx - ax) * (py - ay)) / (by - ay) + ax) odd = !odd
      }
      return odd
    }
    expect(palms.filter(inside)).toEqual([])
  })

  it('stops the motorcycle at the edge of the water, and lets it ride between both rivers', () => {
    const { ride } = buildLandmark(siteOf('firdos'), false)
    const terrain = new CityTerrain(() => [ride])
    expect(terrain.touch(1112.6, -1463, 0.36, 0.3, 1.5, 1111, -1464)).not.toBeNull()
    expect(terrain.touch(1118, -1458, 0.36, 0.3, 1.5, 1119, -1460)).toBeNull()
  })
})
