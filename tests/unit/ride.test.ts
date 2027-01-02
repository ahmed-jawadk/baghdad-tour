import { PerspectiveCamera, Vector3 } from 'three/webgpu'
import { describe, expect, it } from 'vitest'
import { BIKE, STEP } from '../../src/config/ride.ts'
import { LAYERS } from '../../src/config/city.ts'
import { ChaseCamera } from '../../src/engine/ride/chase-camera.ts'
import { Motorcycle, standing, type Controls } from '../../src/engine/ride/motorcycle.ts'
import { buildRideData } from '../../src/engine/ride/ride-data.ts'
import { CityTerrain, type Terrain } from '../../src/engine/ride/terrain.ts'
import { NOTHING_PLANTED, type Building, type RoadPiece, type Tile } from '../../src/shared/tile.ts'

const plain: Terrain = { footing: () => ({ height: 0, on: 'road' }), touch: () => null }
const kmh = (speed: number): number => speed * 3.6

function ride(bike: Motorcycle, seconds: number, controls: Partial<Controls>): Motorcycle {
  for (let t = 0; t < seconds; t += STEP)
    bike.step({ throttle: 0, brake: 0, steer: 0, ...controls })
  return bike
}
const at = (x: number, y: number, heading = 0, terrain = plain): Motorcycle =>
  new Motorcycle(terrain, standing(x, y, 0, heading))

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
    height: 20,
    heightEstimated: false,
    landmark: false,
    name: null,
  },
  rings: [[100, 100, 120, 100, 120, 120, 100, 120]],
}
const city = (more: Partial<Tile>): CityTerrain => {
  const tile: Tile = {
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
  }
  const data = buildRideData(tile, [], [])
  return new CityTerrain(() => [data])
}

describe('riding', () => {
  it('pulls away quickly and has a sensible top speed', () => {
    expect(kmh(ride(at(0, 0), 4, { throttle: 1 }).state.speed)).toBeGreaterThan(55)
    const fastest = kmh(ride(at(0, 0), 60, { throttle: 1 }).state.speed)
    expect(fastest).toBeGreaterThan(95)
    expect(fastest).toBeLessThan(118)
  })

  it('goes where it looks: north, and to the east after a right turn', () => {
    const bike = ride(at(0, 0), 3, { throttle: 0.6 })
    expect(bike.state.y).toBeGreaterThan(5)
    expect(bike.state.x).toBeCloseTo(0)
    ride(bike, 1.2, { throttle: 0.4, steer: 1 })
    expect(bike.state.heading).toBeGreaterThan(0.3)
    expect(bike.state.x).toBeGreaterThan(1)
    expect(bike.state.lean).toBeGreaterThan(0.2)
    expect(bike.state.lean).toBeLessThan(0.8)
  })

  it('stops, stays, and walks backwards when the brake is held', () => {
    const bike = ride(at(0, 0), 5, { throttle: 1 })
    const from = bike.state.y
    while (bike.state.speed > 0.05) ride(bike, STEP, { brake: 1 })
    expect(bike.state.y - from).toBeLessThan(28)
    ride(bike, 1, {})
    expect(bike.state.speed).toBe(0)
    ride(bike, 2, { brake: 1 })
    expect(bike.state.speed).toBeCloseTo(-BIKE.reverse, 1)
  })

  it('is slower on earth and grass', () => {
    const soft: Terrain = { ...plain, footing: () => ({ height: 0, on: 'soft' }) }
    const speed = kmh(ride(at(0, 0, 0, soft), 40, { throttle: 1 }).state.speed)
    expect(speed).toBeGreaterThan(40)
    expect(speed).toBeLessThan(85)
  })
})

describe('the camera behind the bike', () => {
  /** Rides along and returns the height of the camera above the road and the largest turn between two pictures. */
  function film(bike: Motorcycle, terrain: Terrain, seconds: number, controls: Partial<Controls>) {
    const camera = new PerspectiveCamera(52, 16 / 9)
    const chase = new ChaseCamera()
    chase.begin(bike.state, null)
    const heights: number[] = []
    let [last, turn] = [NaN, 0]
    for (let t = 0; t < seconds; t += STEP) {
      ride(bike, STEP / 2, controls)
      chase.update(bike.state, terrain, camera, STEP)
      const { x, y, z } = camera.position
      // The road behind can be higher than the bike.
      heights.push(y - terrain.footing(x, -z, y - 1.4).height)
      const tilt = Math.asin((y - chase.target.y) / camera.position.distanceTo(chase.target))
      if (!Number.isNaN(last)) turn = Math.max(turn, Math.abs(tilt - last))
      last = tilt
    }
    return { lowest: Math.min(...heights), highest: Math.max(...heights), turn }
  }

  it('looks aside to a famous place until the bike rides off, and then forward again', () => {
    const camera = new PerspectiveCamera(52, 16 / 9)
    const chase = new ChaseCamera()
    const bike = at(0, 0, -0.5)
    chase.begin(bike.state, null, 0.5)
    const facing = (seconds: number, controls: Partial<Controls>): number => {
      for (let t = 0; t < seconds; t += STEP) {
        ride(bike, STEP / 2, controls)
        chase.update(bike.state, plain, camera, STEP)
      }
      const { x, z } = camera.getWorldDirection(new Vector3())
      return Math.atan2(x, -z)
    }
    expect(facing(3, {})).toBeGreaterThan(0.3)
    expect(facing(4, { throttle: 1 })).toBeCloseTo(-0.5, 2)
  })

  it('keeps its height above the road on a bridge and in an underpass', () => {
    for (const top of [6, -5.5]) {
      const heights = [0, 0, top, top, 0, 0]
      const points = [0, 50, 40, 50, 100, 50, 160, 50, 220, 50, 256, 50]
      const terrain = city({ roads: [road(points, { heights, level: top > 0 ? 1 : 0 })] })
      const bike = at(8, 50, Math.PI / 2, terrain)
      bike.state = { ...bike.state, up: 0.08, speed: 14 }
      const { lowest, highest, turn } = film(bike, terrain, 15, { throttle: 0.32 })
      expect(bike.state.x).toBeGreaterThan(190)
      expect(lowest).toBeGreaterThan(1.45)
      expect(highest).toBeLessThan(2.35)
      expect(turn).toBeLessThan(0.004)
    }
  })

  it('stays calm when the bike stops at a wall', () => {
    const terrain = city({ buildings: [tower] })
    const bike = at(110, 60, 0, terrain)
    bike.state = { ...bike.state, speed: 20 }
    expect(film(bike, terrain, 4, { throttle: 1 }).turn).toBeLessThan(0.004)
    expect(bike.state.speed).toBeLessThan(1)
  })
})

describe('the city under the wheels', () => {
  it('never goes through a wall, not even at full speed', () => {
    const terrain = city({ buildings: [tower] })
    for (const start of [40, 40.13, 40.31, 40.52]) {
      const bike = at(110, start, 0, terrain)
      bike.state = { ...bike.state, speed: 32 }
      ride(bike, 4, { throttle: 1 })
      expect(bike.state.y).toBeLessThan(100)
      expect(bike.state.speed).toBeLessThan(2)
    }
  })

  it('slides along a wall instead of stopping', () => {
    const bike = at(86, 60, 0.3, city({ buildings: [tower] }))
    bike.state = { ...bike.state, speed: 14 }
    ride(bike, 7, { throttle: 0.5 })
    expect(bike.state.y).toBeGreaterThan(120)
    expect(bike.state.speed).toBeGreaterThan(8)
  })

  it('knows street, pavement and open ground', () => {
    const terrain = city({ roads: [road([0, 50, 256, 50])] })
    const street = terrain.footing(100, 52, 0)
    expect(street.on).toBe('road')
    // A kerb that you can feel, but that a wheel can climb.
    expect(LAYERS.pavement - street.height).toBeGreaterThan(0.06)
    expect(LAYERS.pavement - street.height).toBeLessThan(0.15)
    expect(terrain.footing(100, 56, 0)).toEqual({ height: LAYERS.pavement, on: 'pavement' })
    expect(terrain.footing(100, 70, 0)).toEqual({ height: 0, on: 'soft' })
  })

  it('tells the bridge from the street below it', () => {
    const bridge = road([0, 50, 60, 50, 120, 50], { level: 1, bridge: true, heights: [0, 6, 6] })
    const terrain = city({ roads: [bridge, road([100, 0, 100, 120])] })
    expect(terrain.footing(100, 50, 6).height).toBeCloseTo(6.08, 1)
    expect(terrain.footing(100, 50, 0).height).toBeLessThan(0.1)
    const over = ride(at(2, 48, Math.PI / 2, terrain), 7, { throttle: 0.7 })
    // The edges of this ramp are sharper than any on the map, so the springs swing out a little.
    expect(Math.abs(over.state.up - 6.08)).toBeLessThan(0.1)
    const under = ride(at(103, 20, 0, terrain), 5, { throttle: 0.7 })
    expect(under.state.y).toBeGreaterThan(60)
    expect(under.state.up).toBeLessThan(0.15)
  })

  it('goes down into an underpass and up again, without flying', () => {
    const dip = road([20, 50, 70, 50, 120, 50, 170, 50], { heights: [0, -5, -5, 0] })
    const bike = at(22, 50, Math.PI / 2, city({ roads: [dip] }))
    let lowest = 0
    let flights = 0
    for (let t = 0; t < 12 && bike.state.x < 175; t += STEP) {
      ride(bike, STEP, { throttle: 0.6 })
      lowest = Math.min(lowest, bike.state.up)
      if (bike.news.flying) flights++
    }
    expect(Math.abs(lowest + 4.92)).toBeLessThan(0.1)
    expect(Math.abs(bike.state.up - 0.08)).toBeLessThan(0.1)
    expect(flights * STEP).toBeLessThan(0.4)
  })

  it('rides over a subway for people on foot, which is not drawn', () => {
    const subway = road([50, 40, 50, 60, 50, 80, 50, 100], {
      ...{ kind: 'path', width: 2, heights: [0, -3.2, -3.2, 0] },
    })
    const bike = ride(at(50, 20, 0, city({ roads: [subway] })), 14, { throttle: 0.7 })
    expect(bike.state.y).toBeGreaterThan(105)
    expect(bike.state.up).toBeCloseTo(0)
  })

  it('opens the wall of a tunnel for a lane that lies in the next tile', () => {
    const lane = road([0, 50, 100, 50], { level: -1, tunnel: true, heights: [-5, -5] })
    const next = road([0, 58, 100, 58], { level: -1, tunnel: true, heights: [-5, -5] })
    const wallBetween = (terrain: CityTerrain): boolean =>
      terrain.touch(50, 55.4, 0.3, -4.7, -4, 50, 52) !== null
    expect(wallBetween(city({ roads: [lane] }))).toBe(true)
    expect(wallBetween(city({ roads: [lane], beyond: [next] }))).toBe(false)
  })

  it('glides up a ramp that consists of many short pieces', () => {
    // Every piece once counted as ground five metres before its beginning, so the rider climbed invisible stairs.
    const xs = Array.from({ length: 28 }, (_, i) => i * 8)
    const heightOf = (x: number): number =>
      6 * (0.5 - 0.5 * Math.cos(Math.min(1, x / 120) * Math.PI))
    const ramp = road(
      xs.flatMap((x) => [x, 50]),
      { level: 1, bridge: true, heights: xs.map(heightOf) },
    )
    const terrain = city({ roads: [ramp] })
    const bike = at(1, 50, Math.PI / 2, terrain)
    bike.state = { ...bike.state, up: 0.08, speed: 14 }
    let [jolt, nod] = [0, 0]
    let [older, old] = [bike.state, bike.state]
    for (let t = 0; t < 12 && bike.state.x < 200; t += STEP) {
      ride(bike, STEP / 2, { throttle: 0.4 })
      const now = bike.state
      if (t > 0.5) {
        jolt = Math.max(jolt, Math.abs(now.up - 2 * old.up + older.up) / STEP ** 2 / BIKE.gravity)
        nod = Math.max(nod, (Math.abs(now.pitch - old.pitch) / STEP) * (180 / Math.PI))
      }
      ;[older, old] = [old, now]
    }
    expect(bike.state.up).toBeGreaterThan(5.9)
    expect(jolt).toBeLessThan(0.5)
    expect(nod).toBeLessThan(14)
  })

  it('stops at the river, but not on the bridge', () => {
    const river = {
      kind: 'water' as const,
      name: null,
      rings: [[0, 100, 256, 100, 256, 200, 0, 200]],
    }
    const bridge = road([50, 60, 50, 95, 50, 205, 50, 240], {
      ...{ level: 1, bridge: true, heights: [0, 3, 3, 0] },
    })
    const terrain = city({ areas: [river], roads: [bridge] })
    expect(ride(at(150, 70, 0, terrain), 6, { throttle: 0.8 }).state.y).toBeLessThan(100)
    expect(ride(at(52, 62, 0, terrain), 14, { throttle: 0.6 }).state.y).toBeGreaterThan(205)
  })

  it('starts on the right-hand side of the nearest street, in the direction you look', () => {
    const terrain = city({ roads: [road([0, 50, 256, 50])] })
    const east = terrain.nearestRoad(100, 80, 1.2)
    expect(east?.heading).toBeCloseTo(Math.PI / 2)
    expect(east?.y).toBeCloseTo(47.5)
    expect(terrain.nearestRoad(100, 80, -1.2)?.y).toBeCloseTo(52.5)
  })
})
