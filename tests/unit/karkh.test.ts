import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { buildLandmark } from '../../src/engine/city/landmarks/build-landmark.ts'
import { LANDMARK_TEXTS } from '../../src/content/landmarks.ts'
import type { LandmarkSite } from '../../src/shared/landmarks.ts'
import { wrongTriangles } from './triangles.ts'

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

/** Every place with the height of its highest solid part, and the most triangles that a phone should get for it. */
const PLACES = [
  ['station', 32, 60_000],
  ['bunnieh', 53.7, 40_000],
  ['iraq-museum', 17, 50_000],
  ['jars', 6.3, 12_000],
  ['eagles', 7.9, 2_000],
  ['zawraa-gate', 15.3, 12_000],
] as const

describe.skipIf(sites.length === 0)('the places of الكرخ', () => {
  for (const [id, high, most] of PLACES)
    it(`builds ${id} closed, as high as measured, and light enough`, () => {
      const { main, near, far, lattice, footprints } = buildLandmark(siteOf(id), true)
      for (const mesh of [main, near, far, lattice]) expect(mesh ? wrongTriangles(mesh) : 0).toBe(0)
      expect(Math.max(...footprints.heights)).toBeCloseTo(high, 1)
      const count = [main, near].reduce((sum, mesh) => sum + (mesh?.index.length ?? 0) / 3, 0)
      expect(count).toBeLessThan(most)
    })

  it('has a card with a creator for each of them', () => {
    // Who built the gate of الزوراء is not known. Its card names غازي السعودي, who made the two murals.
    for (const [id] of PLACES) expect(LANDMARK_TEXTS[id]?.by?.ar).toBeTruthy()
  })
})
