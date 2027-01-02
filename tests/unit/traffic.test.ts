import { describe, expect, it } from 'vitest'
import {
  DRIVING,
  LIGHTS,
  STREET_LIFE,
  TRAFFIC,
  VEHICLES,
  VEHICLE_TYPES,
} from '../../src/config/traffic.ts'
import { VEHICLE_SIGNS } from '../../src/content/vehicle-signs.ts'
import { SHEET, VEHICLE_PLACES } from '../../src/engine/city/look/sign-layout.ts'
import { BusyTerrain } from '../../src/engine/ride/busy-terrain.ts'
import { Motorcycle, standing } from '../../src/engine/ride/motorcycle.ts'
import type { Terrain } from '../../src/engine/ride/terrain.ts'
import { Path } from '../../src/engine/traffic/path.ts'
import { lightAt } from '../../src/engine/traffic/right-of-way.ts'
import { buildLinks, LINK_STRIDE, placeKey } from '../../src/engine/traffic/road-links.ts'
import { RoadNet } from '../../src/engine/traffic/road-net.ts'
import { laneLine, lanesOf } from '../../src/engine/traffic/route.ts'
import { touchBox, Traffic, type TrafficView, type You } from '../../src/engine/traffic/traffic.ts'
import { joinTracks, Tram } from '../../src/engine/traffic/tram.ts'
import type { Pose } from '../../src/engine/traffic/pose.ts'
import { NOTHING_PLANTED, type RoadPiece, type Tile } from '../../src/shared/tile.ts'
import type { TrafficSignal } from '../../src/shared/world.ts'

const road = (points: number[], more: Partial<RoadPiece> = {}): RoadPiece => ({
  ...{
    kind: 'primary',
    oneway: false,
    bridge: false,
    tunnel: false,
    link: false,
    restricted: false,
  },
  ...{ shops: 'none', level: 0, width: 14, name: null, heights: null, points },
  ...more,
})
const tile = (roads: RoadPiece[], tracks: number[][] = []): Tile => ({
  ...{
    tx: 0,
    ty: 0,
    areas: [],
    buildings: [],
    pavements: [],
    ...NOTHING_PLANTED,
    beyond: [],
    roads,
    tracks,
  },
})
/** Two main streets that cross in the middle. */
const CROSS = tile([road([0, 200, 200, 200, 400, 200]), road([200, 0, 200, 200, 200, 400])])

function trafficOn(city: Tile, options: { vehicles?: number; signals?: TrafficSignal[] } = {}) {
  const horns: unknown[] = []
  const traffic = new Traffic({
    quality: { vehicles: options.vehicles ?? 30, busy: 300 },
    signals: () => options.signals ?? [],
    news: { horn: (from) => horns.push(from), bell: () => undefined },
  })
  traffic.addTile('0_0', buildLinks(city))
  const view: TrafficView = { x: 200, y: 200, distance: 80, eye: { x: 200, y: 200 }, you: null }
  const drive = (seconds: number, you: You | null = null, each?: () => void): void => {
    for (let i = 0; i < seconds / TRAFFIC.step; i++) {
      traffic.update(TRAFFIC.step, { ...view, you })
      each?.()
    }
  }
  return { traffic, drive, horns }
}

const pose = (more: Partial<Pose> = {}): Pose => ({
  ...{ x: 0, y: 0, up: 0, heading: 0, pitch: 0, lean: 0, rolled: 0 },
  ...more,
})

describe('who drives', () => {
  it('has no cars and no taxis, as the owner decided', () => {
    expect(
      VEHICLES.filter((kind) => /car$|taxi|pickup/i.test(kind) && kind !== 'handcart'),
    ).toEqual([])
    expect([...VEHICLES].sort()).toEqual(
      [
        ...['bicycle', 'bus', 'doubleDecker', 'handcart', 'hiace', 'kia'],
        ...['motorcycle', 'tram', 'tuktuk'],
      ].sort(),
    )
  })

  it('lets nobody drive where they are not allowed to', () => {
    expect(Object.keys(STREET_LIFE.promenade?.shares ?? {}).sort()).toEqual(['bicycle', 'handcart'])
    expect(STREET_LIFE.motorway?.shares).not.toHaveProperty('handcart')
    expect(STREET_LIFE.path).toBeUndefined()
    expect(STREET_LIFE.pedestrian).toBeUndefined()
  })

  it('has room on the sign sheet for everything that is written on them', () => {
    for (const name of Object.keys(VEHICLE_SIGNS) as (keyof typeof VEHICLE_SIGNS)[]) {
      const { left, top, width, height } = VEHICLE_PLACES[name]
      expect(left + width).toBeLessThanOrEqual(SHEET.width)
      expect(top + height).toBeLessThanOrEqual(SHEET.height)
    }
  })
})

describe('the road network', () => {
  it('cuts streets at junctions and leaves out paths and parking', () => {
    const { links } = buildLinks(
      tile([
        ...CROSS.roads,
        road([10, 10, 50, 50], { kind: 'path' }),
        road([10, 10, 50, 50], { kind: 'service' }),
        road([10, 10, 50, 50], { restricted: true }),
      ]),
    )
    expect(links.length / LINK_STRIDE).toBe(4)
  })

  it('gives the same place the same name in two tiles', () => {
    expect(placeKey(256, 12.35)).toBe(placeKey(256.004, 12.352))
    expect(placeKey(256, 12.35)).not.toBe(placeKey(256.05, 12.35))
    expect(placeKey(-9000.05, 4000)).not.toBe(placeKey(-9000, 4000))
  })

  it('joins tiles and forgets them completely', () => {
    const net = new RoadNet(() => [])
    net.add('a', buildLinks(tile([road([0, 0, 256, 0])])))
    net.add('b', buildLinks(tile([road([256, 0, 400, 0])])))
    expect(net.links[0]?.to).toBe(net.links[1]?.from)
    net.remove('a')
    expect(net.links).toHaveLength(1)
    expect(net.links[0]?.from.links).toHaveLength(1)
    net.remove('b')
    expect((net as unknown as { nodes: Map<number, unknown> }).nodes.size).toBe(0)
  })

  it('keeps the two directions of a main street apart where the map puts them too close', () => {
    const net = new RoadNet(() => [])
    const [there, back] = [
      road([0, 0, 200, 0], { oneway: true, width: 10 }),
      road([200, 6, 0, 6], { oneway: true, width: 10 }),
    ]
    net.add('a', buildLinks(tile([there, back])))
    expect(net.links.map(({ left }) => left)).toEqual([3, 3])
    for (const link of net.links) {
      const [least, most] = lanesOf(link, 'kia')
      // Not further left than the middle between both directions.
      expect(least).toBeGreaterThanOrEqual(-3 + VEHICLE_TYPES.kia.width / 2)
      expect(most).toBeGreaterThan(least)
    }
    // Nothing comes from the front in a single one-way street.
    net.add('b', buildLinks(tile([road([0, 50, 200, 50], { oneway: true, width: 10 })])))
    expect(net.links.at(-1)?.left).toBe(5)
  })

  it('drives on the right in both directions', () => {
    const net = new RoadNet(() => [])
    net.add('a', buildLinks(tile([road([0, 0, 100, 0])])))
    const [link] = net.links
    if (!link) throw new Error('no link')
    // Eastwards, the right side is in the south. Westwards, it is in the north.
    expect(laneLine({ link, back: false }, 3)[0]?.[1]).toBeCloseTo(-3)
    expect(laneLine({ link, back: true }, 3)[0]?.slice(0, 2)).toEqual([100, 3])
  })
})

describe('a path', () => {
  it('makes corners round, and slower the tighter they are', () => {
    const along = (round: number): Path => {
      const path = new Path()
      for (const [x, y] of [
        [0, 0],
        [50, 0],
        [50, 50],
      ] as const)
        path.add({ x, y, up: 0, round })
      path.close()
      return path
    }
    const [tight, wide] = [along(2), along(12)]
    expect(tight.end).toBeLessThan(100)
    expect(wide.end).toBeLessThan(tight.end)
    expect(tight.allowed(48, 52, 2)).toBeLessThan(wide.allowed(48, 52, 2))
    expect(tight.allowed(0, 10, 2)).toBe(Infinity)
    const [a, b] = [wide.line(0, wide.end, 1), wide.line(0, wide.end, 1)]
    expect(a).toEqual(b)
  })
})

describe('traffic lights', () => {
  it('never show green to both streets', () => {
    for (let time = 0; time < 200; time += 0.5)
      for (const crossing of [0, 3, 17]) {
        const both = [lightAt(crossing, 0, time), lightAt(crossing, 1, time)]
        expect(both).toContain('red')
      }
  })

  it('stop everybody at red', () => {
    const lights = [
      { x: 190, y: 200, heading: Math.PI / 2, phase: 0 },
      { x: 210, y: 200, heading: -Math.PI / 2, phase: 0 },
      { x: 200, y: 190, heading: 0, phase: 1 },
      { x: 200, y: 210, heading: Math.PI, phase: 1 },
    ] as const
    const signals = lights.map((light) => ({ ...light, half: 7, crossing: 0 }))
    const { traffic, drive } = trafficOn(CROSS, { signals })
    const passed = { red: 0, green: 0, amber: 0 }
    drive(LIGHTS.green * 6, null, () => {
      for (const { before, pose: now, reach, age } of traffic.vehicles)
        for (const signal of signals) {
          // Somebody who has just appeared right at the line can't stop any more.
          if (age < 5) continue
          const ahead = (p: Pose): number =>
            (p.x - signal.x) * Math.sin(signal.heading) +
            (p.y - signal.y) * Math.cos(signal.heading) +
            // The line where they stop is a metre in front of the light.
            (reach + 1)
          const near = Math.hypot(now.x - signal.x, now.y - signal.y) < 8 + reach
          if (
            near &&
            Math.cos(now.heading - signal.heading) > 0.9 &&
            ahead(before) <= 0 &&
            ahead(now) > 0
          )
            passed[traffic.lightOf(signal)]++
        }
    })
    expect(passed.green).toBeGreaterThan(10)
    expect(passed.red).toBe(0)
  })
})

describe('drivers', () => {
  it('keep moving and never drive through each other', () => {
    const { traffic, drive } = trafficOn(CROSS)
    let [seen, moving, touching] = [0, 0, 0]
    drive(20)
    drive(60, null, () => {
      for (const a of traffic.vehicles) {
        seen++
        if (a.speed > 0.5) moving++
        for (const b of traffic.vehicles)
          if (a !== b && touchBox(b.pose, b.type, a.x, a.y, 0.05)) touching++
      }
    })
    expect(traffic.vehicles.length).toBeGreaterThan(8)
    expect(moving / seen).toBeGreaterThan(0.6)
    expect(touching / seen).toBeLessThan(0.002)
  })

  it('stop behind you in a narrow street, use the horn, and drive on when you are gone', () => {
    const alley = tile([
      road([0, 200, 400, 200], { kind: 'street', width: 4.4, oneway: true, shops: 'mixed' }),
    ])
    const { traffic, drive, horns } = trafficOn(alley, { vehicles: 14 })
    const you = { x: 200, y: 200, up: 0, heading: Math.PI / 2, speed: 0 }
    drive(45, you)
    // A motorcycle still finds a way through, but a tuk-tuk is too wide.
    const waiting = traffic.vehicles.filter(
      ({ kind, x, speed }) => kind === 'tuktuk' && x < 200 && x > 150 && speed < 0.3,
    )
    expect(waiting.length).toBeGreaterThan(0)
    for (const { x, reach } of waiting)
      expect(200 - x - reach).toBeGreaterThan(DRIVING.behindYou - 1.5)
    expect(horns.length).toBeGreaterThan(0)
    drive(8)
    expect(waiting.some(({ speed }) => speed > 1)).toBe(true)
  })

  it('drive around you where there is room', () => {
    const { traffic, drive } = trafficOn(tile([road([0, 200, 400, 200], { oneway: true })]))
    const you = { x: 200, y: 200, up: 0, heading: Math.PI / 2, speed: 0 }
    let passed = 0
    drive(40, you, () => {
      for (const { before, pose: now } of traffic.vehicles)
        if (before.x < 200 && now.x >= 200) passed++
      for (const { x, y, reach } of traffic.vehicles)
        expect(Math.hypot(x - 200, y - 200)).toBeGreaterThan(Math.min(1, reach))
    })
    expect(passed).toBeGreaterThan(4)
  })

  it('leave nothing behind when the city is seen from high up', () => {
    const { traffic, drive } = trafficOn(CROSS)
    drive(10)
    traffic.update(0.03, {
      x: 200,
      y: 200,
      distance: TRAFFIC.highest + 1,
      eye: { x: 0, y: 0 },
      you: null,
    })
    expect(traffic.vehicles).toHaveLength(0)
    for (const { from, to } of traffic.net.links)
      expect(from.coming.size + to.coming.size + from.holders.size + to.holders.size).toBe(0)
  })
})

describe('bumping into somebody', () => {
  it('pushes you out of a vehicle by the shortest way', () => {
    const bus = VEHICLE_TYPES.bus
    const beside = touchBox(pose(), bus, bus.width / 2 + 0.2, 0, 0.36)
    expect(beside?.normalX).toBeCloseTo(1)
    expect(beside?.depth).toBeCloseTo(0.16)
    expect(touchBox(pose(), bus, bus.width / 2 + 0.5, 0, 0.36)).toBeNull()
    const front = bus.wheelbase / 2 + bus.nose
    expect(touchBox(pose(), bus, 0, front + 0.1, 0.36)?.normalY).toBeCloseTo(1)
  })

  it('stops the motorcycle, even at full speed', () => {
    const flat: Terrain = { footing: () => ({ height: 0, on: 'road' }), touch: () => null }
    const bus = pose({ y: 60 })
    const terrain = new BusyTerrain(flat, (x, y, radius) =>
      touchBox(bus, VEHICLE_TYPES.bus, x, y, radius),
    )
    const bike = new Motorcycle(terrain, { ...standing(0.3, 0, 0, 0), speed: 28 })
    for (let i = 0; i < 300; i++) bike.step({ throttle: 1, brake: 0, steer: 0 })
    const back =
      60 + VEHICLE_TYPES.bus.wheelbase / 2 + VEHICLE_TYPES.bus.nose - VEHICLE_TYPES.bus.length
    const inside = Math.abs(bike.state.x) < 1.2 && bike.state.y > back
    expect(inside).toBe(false)
  })
})

describe('the tram', () => {
  const line = [10, 100, 60, 100, 120, 100, 200, 100]

  it('joins its track from all tiles, in any order and direction', () => {
    const pieces = [
      [120, 100, 200, 100],
      [60, 100, 10, 100],
      [60, 100, 120, 100],
    ]
    expect(joinTracks(pieces)).toEqual(line)
    expect(joinTracks([...pieces].reverse())).toEqual(line)
    // The next tile is still missing, because the track ends exactly at its border.
    expect(joinTracks([[10, 100, 256, 100]])).toBeNull()
    expect(joinTracks([])).toBeNull()
  })

  it('rides from one end to the other and back, and waits for people', () => {
    const tram = Tram.on(line)
    if (!tram) throw new Error('no tram')
    const street = { movers: [], rider: null, seconds: 0, random: () => 0.5, horn: () => undefined }
    let bells = 0
    const xs: number[] = []
    for (let i = 0; i < 260 / TRAFFIC.step; i++) {
      tram.step(TRAFFIC.step, street, () => bells++)
      xs.push(tram.x)
      expect(tram.speed).toBeLessThanOrEqual(20 / 3.6)
    }
    expect(Math.max(...xs)).toBeGreaterThan(190)
    expect(xs.at(-1)).toBeLessThan(Math.max(...xs) - 50)
    expect(Math.min(...xs)).toBeGreaterThan(10)
    expect(bells).toBeGreaterThan(1)
  })
})
