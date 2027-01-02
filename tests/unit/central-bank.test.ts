import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { buildLandmark } from '../../src/engine/city/landmarks/build-landmark.ts'
import { BLADES, outlineAt, UP } from '../../src/engine/city/landmarks/models/central-bank/plan.ts'
import type { LandmarkSite } from '../../src/shared/landmarks.ts'
import { distanceToLine } from '../../src/engine/world/geometry.ts'
import { turn } from '../../src/shared/outline.ts'
import { wrongTriangles } from './triangles.ts'

/** The two outlines as the map has them, in metres from the middle of the tower. */
const SITE: LandmarkSite = {
  ...{ id: 'central-bank', x: 0, y: 0, up: 0, clear: 0, rounds: [] },
  shapes: [
    [BLADES.flatMap(({ from, to }) => [...from, ...to])],
    [
      [
        ...[-73, 105, -74.1, 101.1, -73.2, 92.2, -67.9, 74.7, -53.8, 41.2, -18.2, -34],
        ...[-14.3, -35.4, -9.9, -35.1, 4.8, -32.6, 34.3, -19.1, 43.7, -14.7, 46.4, -11.4],
        ...[47, -7.9, 14.2, 62.3, -3.8, 100.6, -21.6, 122.5, -23.8, 124.2, -26, 125.1],
        ...[-29, 124.8, -68.6, 108.3],
      ],
    ],
  ],
}

const lengthOf = (kind: string, up: number): number[] =>
  outlineAt(up)
    .filter((side) => side.kind === kind)
    .map(({ from, to }) => Math.hypot(to[0] - from[0], to[1] - from[1]))

describe('برج البنك المركزي', () => {
  const { main, near, footprints } = buildLandmark(SITE, true)

  it('can be seen from outside on every side', () => {
    expect(wrongTriangles(main)).toBe(0)
    expect(near && wrongTriangles(near)).toBe(0)
  })

  it('is 170 m high, and light enough for a phone', () => {
    expect(Math.max(...footprints.heights)).toBeCloseTo(170, 1)
    expect(main.index.length / 3).toBeLessThan(60_000)
  })

  it('stays a closed outline that never turns inside out', () => {
    for (let up = UP.foot; up <= UP.top; up += 2) {
      const sides = outlineAt(up)
      sides.forEach(({ to }, i) => {
        const next = sides[(i + 1) % sides.length]?.from ?? [NaN, NaN]
        expect(Math.hypot(next[0] - to[0], next[1] - to[1])).toBeLessThan(1e-6)
      })
      expect(turn(sides.flatMap(({ from }) => from))).toBeLessThan(0)
    }
  })

  it('has its upper windows between the blades, and the lower ones inside them', () => {
    expect(Math.max(...lengthOf('split', 130))).toBeLessThan(0.01)
    expect(Math.max(...lengthOf('window', 130))).toBeGreaterThan(5)
    expect(Math.max(...lengthOf('window', UP.tips))).toBeLessThan(0.01)
    expect(Math.max(...lengthOf('split', UP.tips))).toBeGreaterThan(3)
  })
})

const MANIFEST = 'public/world/manifest.json'

describe.skipIf(!existsSync(MANIFEST))('برج البنك المركزي on the map', () => {
  it('has its blades where the map draws the tower', () => {
    const { build } = JSON.parse(readFileSync(MANIFEST, 'utf8')) as { build: string }
    const file = readFileSync(`public/world/${build}/landmarks.json`, 'utf8')
    const site = (JSON.parse(file) as LandmarkSite[]).find(({ id }) => id === 'central-bank')
    const ring = site?.shapes[0]?.[0]
    if (!site || !ring) throw new Error('Run npm run data:build -- --from tiles')
    const closed = [...ring, ...ring.slice(0, 2)]
    for (const { from, to } of BLADES)
      for (const [east, north] of [from, to])
        expect(distanceToLine(site.x + east, site.y + north, closed)).toBeLessThan(2.5)
  })
})
