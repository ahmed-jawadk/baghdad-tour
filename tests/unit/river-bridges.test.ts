import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { joinLines, measureDeck, outlineOfDeck, withRise } from '../../data-pipeline/lib/deck.ts'
import { besideModels } from '../../src/engine/city/build/railings.ts'
import { ribbon } from '../../src/engine/city/build/ribbon.ts'
import { buildLandmark } from '../../src/engine/city/landmarks/build-landmark.ts'
import { CityTerrain } from '../../src/engine/ride/terrain.ts'
import { nearestLandmark } from '../../src/engine/world/nearest-landmark.ts'
import type { LandmarkSite } from '../../src/shared/landmarks.ts'
import { wrongTriangles } from './triangles.ts'

const flat = (points: number[]): { points: number[]; heights: number[] } => ({
  points,
  heights: points.filter((_, i) => i % 2 === 0).map(() => 6),
})

describe('the deck of a bridge', () => {
  const span = { from: 50, long: 200 }

  it('joins the pieces of a road, and says when one is missing', () => {
    expect(joinLines([flat([0, 0, 10, 0]), flat([10, 0, 30, 0])]).points).toEqual([
      0, 0, 10, 0, 30, 0,
    ])
    expect(() => joinLines([flat([0, 0, 10, 0]), flat([12, 0, 30, 0])])).toThrow(/don't touch/)
  })

  it('rises to the middle, and is level again at both ends', () => {
    const line = flat([0, 0, 300, 0])
    const { points, heights } = withRise(line, line, span, 2)
    expect(Math.max(...heights)).toBeCloseTo(8, 1)
    heights.forEach((height, i) => {
      const along = points[i * 2] ?? 0
      if (along <= 50 || along >= 250) expect(height).toBe(6)
    })
    // No edge that a wheel would feel. The rounded ends of our ramps change their slope by one percent per piece.
    const slopes = heights.slice(1).map((height, i) => {
      const length = (points[i * 2 + 2] ?? 0) - (points[i * 2] ?? 0)
      return (height - (heights[i] ?? 0)) / length
    })
    slopes.slice(1).forEach((slope, i) => {
      expect(Math.abs(slope - (slopes[i] ?? 0))).toBeLessThan(0.01)
    })
  })

  it('carries both directions of a street', () => {
    const lines = [flat([0, 3, 300, 3]), flat([300, -3, 0, -3])]
    const { points, half } = measureDeck(lines, span, 10)
    expect(half).toBeCloseTo(8)
    expect(points.filter((_, i) => i % 2 === 1).every((y) => Math.abs(y) < 1e-9)).toBe(true)
    const ring = outlineOfDeck(points, half, 2)
    expect(Math.max(...ring.filter((_, i) => i % 2 === 1))).toBeCloseTo(10)
    expect(Math.min(...ring.filter((_, i) => i % 2 === 0))).toBeCloseTo(50)
    expect(Math.max(...ring.filter((_, i) => i % 2 === 0))).toBeCloseTo(250)
  })

  it('leaves the plain railing out exactly where the model begins', () => {
    const stops = ribbon([0, 0, 300, 0], [6, 6])
    const parts = besideModels(stops, [[[50, -9, 250, -9, 250, 9, 50, 9]]])
    expect(parts.map((part) => [part[0]?.x ?? 0, part.at(-1)?.x ?? 0])).toEqual([
      [0, expect.closeTo(50, 1)],
      [expect.closeTo(250, 1), 300],
    ])
    expect(besideModels(stops, [])).toEqual([stops])
  })
})

describe('the card of a bridge', () => {
  const ring = [0, -10, 400, -10, 400, 10, 0, 10]
  const deck = { points: [0, 0, 400, 0], heights: [6, 6], half: 8, spans: [400] }
  const place = (id: string, x: number): LandmarkSite => ({
    ...{ id, x, y: 0, up: 0, clear: 0, rounds: [], shapes: [] },
  })
  const bridge: LandmarkSite = { ...place('bridge', 200), shapes: [[ring]], deck }

  it('waits behind the arch that stands on it', () => {
    const sites = [bridge, place('arch', 380)]
    expect(nearestLandmark(sites, 200, 0, 62)).toBe('bridge')
    expect(nearestLandmark(sites, 360, 0, 62)).toBe('arch')
  })
})

type Beside = (metres: number) => [x: number, y: number]

const sites = ((): LandmarkSite[] => {
  const world = 'public/world/'
  if (!existsSync(`${world}manifest.json`)) return []
  const { build } = JSON.parse(readFileSync(`${world}manifest.json`, 'utf8')) as { build: string }
  return JSON.parse(readFileSync(`${world}${build}/landmarks.json`, 'utf8')) as LandmarkSite[]
})().filter(({ deck }) => deck)

describe.skipIf(sites.length === 0)('the bridges over the Tigris', () => {
  it('are all there', () => {
    expect(sites.map(({ id }) => id)).toEqual([
      'jumhuriya-bridge',
      'ahrar-bridge',
      'shuhada-bridge',
      'aimma-bridge',
      'sarafiya-bridge',
    ])
  })

  /** A place in the middle of the bridge: metres to the right of the road, when you come from the first abutment. */
  const middleOf = ({ deck }: LandmarkSite): { road: number; beside: Beside } => {
    if (!deck) throw new Error('no bridge')
    const { points, heights } = deck
    const i = Math.floor(heights.length / 2)
    const [ax = 0, ay = 0, bx = 0, by = 0] = points.slice(i * 2, i * 2 + 4)
    const length = Math.hypot(bx - ax, by - ay)
    return {
      road: heights[i] ?? 0,
      beside: (metres) => [ax + ((by - ay) * metres) / length, ay - ((bx - ax) * metres) / length],
    }
  }
  it('keeps you inside the steel of جسر الصرافية, and walkers outside of it', () => {
    const site = sites.find(({ id }) => id === 'sarafiya-bridge')
    if (!site) throw new Error('not built')
    const { main, near, far, lattice, ride } = buildLandmark(site, false)
    for (const mesh of [main, near, far, lattice]) expect(mesh && wrongTriangles(mesh)).toBe(0)
    const terrain = new CityTerrain(() => [ride])
    const { road, beside } = middleOf(site)
    const ground = (metres: number): number => terrain.footing(...beside(metres), road).height
    /** The first distance from the middle at which the motorcycle can't go on, seen from a place where it stands. */
    const stopAt = (from: number, way: 1 | -1, up = road): number | undefined =>
      Array.from({ length: 120 }, (_, i) => from + way * i * 0.05).find(
        (metres) =>
          terrain.touch(...beside(metres), 0.36, up + 0.4, up + 1.2, ...beside(from)) !== null,
      )
    // The only footpath is on the right, which is the south.
    const path = road + 0.22
    expect(ground(7)).toBeCloseTo(path, 1)
    expect(ground(-7)).toBe(0)
    // The road is 5 m wide on both sides, and nobody rides through the steel or over a railing.
    expect(stopAt(0, 1)).toBeCloseTo(5.1, 0)
    expect(stopAt(0, -1)).toBeCloseTo(-5.2, 0)
    expect(stopAt(7, -1, path)).toBeGreaterThan(5.5)
    expect(stopAt(7, 1, path)).toBeLessThan(8.1)
  })

  const withFootpaths = sites.filter(({ id }) => id !== 'sarafiya-bridge')
  it.each(withFootpaths.map((site) => [site.id, site] as const))(
    'lets you ride on the footpath of %s, but not over its railing',
    (_, site) => {
      const { ride, lattice } = buildLandmark(site, false)
      if (!lattice || !site.deck) throw new Error('nothing was built')
      expect(wrongTriangles(lattice)).toBe(0)
      const terrain = new CityTerrain(() => [ride])
      const { points, heights, half } = site.deck
      const i = Math.floor(heights.length / 2)
      const [ax = 0, ay = 0, bx = 0, by = 0] = points.slice(i * 2, i * 2 + 4)
      const length = Math.hypot(bx - ax, by - ay)
      const road = heights[i] ?? 0
      for (const side of [-1, 1]) {
        const beside = (metres: number): [number, number] => [
          ax - (side * (by - ay) * metres) / length,
          ay + (side * (bx - ax) * metres) / length,
        ]
        expect(terrain.footing(...beside(half + 1), road).height).toBeCloseTo(road + 0.22, 1)
        const from = beside(half)
        const stops = (metres: number): boolean =>
          terrain.touch(...beside(metres), 0.36, road + 0.4, road + 1.2, ...from) !== null
        expect(stops(half + 0.5)).toBe(false)
        const reach = Array.from({ length: 40 }, (__, k) => half + k * 0.1).find(stops)
        expect(reach).toBeLessThan(half + 3.5)
      }
    },
  )
})
