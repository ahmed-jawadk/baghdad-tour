import { describe, expect, it } from 'vitest'
import { buildFarStreets, buildRideData } from '../../src/engine/ride/ride-data.ts'
import { StreetPicker, type Sight } from '../../src/engine/ride/street-picker.ts'
import { CityTerrain } from '../../src/engine/ride/terrain.ts'
import { NOTHING_PLANTED, type Building, type RoadPiece, type Tile } from '../../src/shared/tile.ts'

const road = (points: number[], more: Partial<RoadPiece> = {}): RoadPiece => ({
  ...{ kind: 'primary', oneway: false, bridge: false, tunnel: false, link: false },
  ...{ restricted: false, shops: 'none', level: 0, width: 10, name: null, points, heights: null },
  ...more,
})
const tower: Building = {
  ...{
    kind: 'generic',
    source: 'traced',
    style: 'modern',
    height: 30,
    heightEstimated: false,
    landmark: false,
    name: null,
  },
  rings: [[90, 60, 110, 60, 110, 80, 90, 80]],
}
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
function picker(more: Partial<Tile>, detailed = true): StreetPicker {
  const data = buildRideData(tile(more), [], [])
  const far = buildFarStreets(tile(more))
  return new StreetPicker({
    terrain: new CityTerrain(() => [data]),
    farStreets: () => far,
    isDetailed: () => detailed,
    roofAt: () => 0,
  })
}
/** Looks from one place to another, on a screen where 1000 pixels are about as wide as the distance. */
function look(from: [number, number, number], to: [number, number, number]): Sight {
  const [dx, dy, dup] = [to[0] - from[0], to[1] - from[1], to[2] - from[2]]
  const length = Math.hypot(dx, dy, dup)
  return {
    eye: { x: from[0], y: from[1], up: from[2] },
    direction: { x: dx / length, y: dy / length, up: dup / length },
    pixel: 0.001,
  }
}

describe('clicking on a street', () => {
  /** From west to east. */
  const street = road([0, 50, 256, 50])

  it('starts exactly there, in the direction of traffic on that side', () => {
    const streets = picker({ roads: [street] })
    const south = streets.pick(look([100, -100, 120], [140, 47, 0.08]), 8, 0)
    expect(south?.x).toBeCloseTo(140, 0)
    expect(south?.y).toBeCloseTo(47, 0)
    expect(Math.sin(south?.heading ?? 0)).toBeCloseTo(1)
    const north = streets.pick(look([100, -100, 120], [140, 53, 0.08]), 8, 0)
    expect(north?.y).toBeCloseTo(53, 0)
    expect(Math.sin(north?.heading ?? 0)).toBeCloseTo(-1)
  })

  it('never faces the wrong way in a one-way street', () => {
    const streets = picker({ roads: [road([0, 50, 256, 50], { oneway: true })] })
    for (const y of [46.5, 50, 53.5])
      expect(
        Math.sin(streets.pick(look([100, -90, 90], [140, y, 0.08]), 8, 3)?.heading ?? 0),
      ).toBeCloseTo(1)
  })

  it('ignores clicks beside a street, but forgives a few pixels', () => {
    const streets = picker({ roads: [street] })
    expect(streets.pick(look([100, -100, 120], [140, 80, 0]), 8, 0)).toBeNull()
    expect(streets.pick(look([100, -100, 120], [140, 56, 0]), 8, 0)?.y).toBeLessThan(54.2)
    expect(streets.pick(look([100, -100, 2], [140, 5000, 0]), 8, 0)).toBeNull()
  })

  it('does not see a street behind a building', () => {
    const behind = road([0, 95, 256, 95])
    const from: [number, number, number] = [100, -40, 60]
    expect(picker({ roads: [behind] }).pick(look(from, [100, 95, 0.08]), 8, 0)).not.toBeNull()
    const hidden = picker({ roads: [behind], buildings: [tower] })
    expect(hidden.pick(look(from, [100, 95, 0.08]), 8, 0)).toBeNull()
    expect(hidden.pick(look(from, [40, 95, 0.08]), 8, 0)).not.toBeNull()
  })

  it('tells the bridge from the street below it', () => {
    const bridge = road([0, 50, 100, 50, 256, 50], { level: 1, bridge: true, heights: [6, 6, 6] })
    const streets = picker({ roads: [bridge, road([100, 0, 100, 200])] })
    expect(streets.pick(look([100, -60, 90], [100, 50, 6.08]), 8, 0)?.up).toBeCloseTo(6.08, 1)
    expect(streets.pick(look([100, -60, 90], [100, 20, 0.08]), 8, 0)?.up).toBeLessThan(0.2)
  })

  it('finds a bridge at every height, so also where it rises', () => {
    const missed = Array.from({ length: 50 }, (_, i) => 6 + i * 0.05).filter((height) => {
      const heights = [height, height, height]
      const bridge = road([0, 50, 100, 50, 256, 50], { level: 1, bridge: true, heights })
      const sight = look([100, 40, 70], [100, 50, height + 0.08])
      return picker({ roads: [bridge] }).pick(sight, 8, 0) === null
    })
    expect(missed).toEqual([])
  })

  it('finds main streets from high up, before the detailed city is there', () => {
    const streets = picker({ roads: [street] }, false)
    const spot = streets.pick(look([100, -1500, 3000], [140, 60, 0]), 8, 0)
    expect(spot?.exact).toBe(false)
    expect(spot?.x).toBeCloseTo(140, 0)
    expect(streets.pick(look([100, -1500, 3000], [140, 140, 0]), 8, 0)).toBeNull()
  })
})
