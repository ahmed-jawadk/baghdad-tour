/**
 * Rides along real streets of the finished city, without graphics, and finds places where something blocks the way.
 * Needs `npm run data`. Start it with `npm run test:roads`.
 */
import { existsSync, readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { expect } from 'vitest'
import { STEP } from '../../src/config/ride.ts'
import { isDriven } from '../../src/engine/city/build/ground.ts'
import { buildRide } from '../../src/engine/city/build/tile-build.ts'
import { buildLandmark } from '../../src/engine/city/landmarks/build-landmark.ts'
import { Motorcycle, standing, type BikeState } from '../../src/engine/ride/motorcycle.ts'
import type { RideData } from '../../src/engine/ride/ride-data.ts'
import { CityTerrain } from '../../src/engine/ride/terrain.ts'
import { decodeTile, TILE_SIZE, tileIndex, tileKey, type RoadPiece } from '../../src/shared/tile.ts'
import type { LandmarkSite } from '../../src/shared/landmarks.ts'
import type { Manifest } from '../../src/shared/world.ts'

const world = 'public/world/'
const manifest = JSON.parse(readFileSync(`${world}manifest.json`, 'utf8')) as Manifest
const fileOf = (key: string): string => `${world}${manifest.build}/tiles/${key}.bin`
const keys = manifest.tiles.flatMap((run) =>
  Array.from({ length: run.count }, (_, i) => tileKey(run.tx + i, run.ty)),
)
export const open = (key: string) => decodeTile(gunzipSync(readFileSync(fileOf(key))))

/** The famous places have walls too, and none of them may stand in a street. */
export const landmarks = (
  JSON.parse(readFileSync(`${world}${manifest.build}/landmarks.json`, 'utf8')) as LandmarkSite[]
).map((site) => ({ ...site, ride: buildLandmark(site, false).ride }))
/** Metres. The largest place reaches 130 m from its middle. */
const LANDMARK_REACH = 170

/** The roads are sorted by place, so tiles that were not needed for a while will not be needed again. */
const REMEMBERED = 400
const built = new Map<string, RideData | null>()
export function ground(key: string): RideData | null {
  let data = built.get(key)
  if (data === undefined) {
    data = existsSync(fileOf(key)) ? buildRide(open(key)) : null
    built.set(key, data)
    const [oldest] = built.keys()
    if (built.size > REMEMBERED && oldest !== undefined) built.delete(oldest)
  }
  return data
}

/** Follows the middle of a road and returns the place where it got stuck, or null when it reached the end. */
function follow({ points, heights }: RoadPiece): { x: number; y: number; up: number } | null {
  const [x0 = 0, y0 = 0, x1 = 0, y1 = 0] = points
  let around: RideData[] = []
  let middle = ''
  const terrain = new CityTerrain(() => around)
  const bike = new Motorcycle(
    terrain,
    standing(x0, y0, (heights?.[0] ?? 0) + 0.08, Math.atan2(x1 - x0, y1 - y0)),
  )
  let next = 1
  let slow = 0
  for (let time = 0; time < 90; time += STEP) {
    const { x, y, up, heading, speed } = bike.state
    const [tx, ty] = [tileIndex(x), tileIndex(y)]
    if (middle !== tileKey(tx, ty)) {
      middle = tileKey(tx, ty)
      around = tilesAround(x, y)
    }
    while (Math.hypot((points[next * 2] ?? 0) - x, (points[next * 2 + 1] ?? 0) - y) < 4.5) {
      if (++next * 2 >= points.length) return null
    }
    const wanted = Math.atan2((points[next * 2] ?? 0) - x, (points[next * 2 + 1] ?? 0) - y)
    const off = Math.atan2(Math.sin(wanted - heading), Math.cos(wanted - heading))
    const fast = 3 + 6 * Math.max(0, Math.cos(off)) ** 4
    bike.step({
      throttle: speed < fast ? 0.7 : 0,
      brake: speed > fast + 2 ? 0.6 : 0,
      steer: off * 2.4,
    })
    slow = speed < 1 ? slow + STEP : 0
    if (slow > 2.5) return { x, y, up }
  }
  const { x, y, up } = bike.state
  return { x, y, up }
}

const lengthOf = ({ points }: RoadPiece): number => {
  let sum = 0
  for (let i = 0; i + 3 < points.length; i += 2)
    sum += Math.hypot(
      (points[i + 2] ?? 0) - (points[i] ?? 0),
      (points[i + 3] ?? 0) - (points[i + 1] ?? 0),
    )
  return sum
}
/** All pieces of road for vehicles that are long enough to ride on. */
export const roads = keys.flatMap((key) =>
  open(key).roads.filter((r) => isDriven(r) && r.width >= 3 && lengthOf(r) > 15),
)

/** Every bridge, ramp and underpass. In two halves, north and south, because test files run at the same time. */
export function sloped(half: 'south' | 'north'): RoadPiece[] {
  const all = roads.filter((road) => road.heights)
  const middle = Math.ceil(all.length / 2)
  return half === 'south' ? all.slice(0, middle) : all.slice(middle)
}

/** Rides all of them and fails when more than this share is blocked. */
export function report(list: readonly RoadPiece[], most: number): void {
  const stuck = list.flatMap((road) => {
    const place = follow(road)
    return place ? [{ road, place }] : []
  })
  const lines = stuck.map(
    ({ road, place }) =>
      `${road.kind} ${road.name?.ar ?? '-'} level ${road.level}: stuck at ${Object.values(place)
        .map((v) => v.toFixed(1))
        .join(' ')}`,
  )
  console.log(`${stuck.length} of ${list.length} blocked\n${lines.slice(0, 40).join('\n')}`)
  expect(stuck.length / list.length).toBeLessThan(most)
}

/** Joins the pieces of a named street, from one point to another. */
export function route(
  name: string,
  from: readonly [number, number],
  to: readonly [number, number],
): number[] {
  const pieces = roads.filter((road) => road.name?.ar === name).map(({ points }) => points)
  const line: number[] = [...from]
  for (;;) {
    const [x = 0, y = 0] = line.slice(-2)
    const next = pieces.findIndex(([px = 0, py = 0]) => Math.hypot(px - x, py - y) < 1.5)
    if (next < 0) return line
    line.push(...(pieces.splice(next, 1)[0]?.slice(2) ?? []))
    if (Math.hypot((line.at(-2) ?? 0) - to[0], (line.at(-1) ?? 0) - to[1]) < 3) return line
  }
}

/**
 * Rides along a line at an even speed and returns every step, without the first seconds of pulling away. A line that
 * begins on a bridge needs its height in `from`, otherwise he starts on the ground below it.
 */
export function film(line: readonly number[], speed: number, from = 0): BikeState[] {
  const at = (i: number): [number, number] => [line[i * 2] ?? 0, line[i * 2 + 1] ?? 0]
  const [[x0, y0], [x1, y1]] = [at(0), at(1)]
  let around = tilesAround(x0, y0)
  const terrain = new CityTerrain(() => around)
  const { height } = terrain.footing(x0, y0, from)
  const bike = new Motorcycle(terrain, standing(x0, y0, height, Math.atan2(x1 - x0, y1 - y0)))
  bike.state = { ...bike.state, speed }
  const states: BikeState[] = []
  let next = 1
  for (let time = 0; time < 120; time += STEP) {
    const { x, y, heading } = bike.state
    around = tilesAround(x, y)
    while (Math.hypot(at(next)[0] - x, at(next)[1] - y) < 6)
      if (++next * 2 >= line.length) return states.slice(1 / STEP)
    const wanted = Math.atan2(at(next)[0] - x, at(next)[1] - y)
    const off = Math.atan2(Math.sin(wanted - heading), Math.cos(wanted - heading))
    // Gentle like a hand on the throttle, so only the road can shake the bike.
    const missing = speed - bike.state.speed
    bike.step({
      throttle: Math.max(0, Math.min(1, 0.35 + missing * 0.5)),
      brake: 0,
      steer: off * 2,
    })
    states.push(bike.state)
  }
  return states
}

function tilesAround(x: number, y: number): RideData[] {
  const [tx, ty] = [tileIndex(x), tileIndex(y)]
  const tiles = [-1, 0, 1].flatMap((dx) =>
    [-1, 0, 1].flatMap((dy) => ground(tileKey(tx + dx, ty + dy)) ?? []),
  )
  const places = landmarks.filter((l) => Math.hypot(l.x - x, l.y - y) < LANDMARK_REACH + TILE_SIZE)
  return [...tiles, ...places.map(({ ride }) => ride)]
}
