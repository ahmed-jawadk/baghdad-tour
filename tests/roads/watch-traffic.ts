/** Lets traffic drive through real streets without graphics, and counts what must not happen. */
import { existsSync, readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { expect } from 'vitest'
import { QUALITY } from '../../src/config/city.ts'
import { TRAFFIC, VEHICLES } from '../../src/config/traffic.ts'
import { buildLinks } from '../../src/engine/traffic/road-links.ts'
import { touchBox, Traffic } from '../../src/engine/traffic/traffic.ts'
import type { Pose } from '../../src/engine/traffic/pose.ts'
import type { Vehicle } from '../../src/engine/traffic/vehicle.ts'
import { decodeTile, tileIndex, tileKey } from '../../src/shared/tile.ts'
import type { Manifest, TrafficSignal } from '../../src/shared/world.ts'

const world = 'public/world/'
const { build } = JSON.parse(readFileSync(`${world}manifest.json`, 'utf8')) as Manifest
const signals = JSON.parse(readFileSync(`${world}${build}/signals.json`, 'utf8')) as TrafficSignal[]

/** Metres of city around a place. Traffic drives up to 400 m away. */
const CITY = 700

export function trafficAt(x: number, y: number): Traffic {
  const traffic = new Traffic({
    quality: QUALITY.high,
    signals: () => signals,
    news: { horn: () => undefined, bell: () => undefined },
  })
  for (let tx = tileIndex(x - CITY); tx <= tileIndex(x + CITY); tx++)
    for (let ty = tileIndex(y - CITY); ty <= tileIndex(y + CITY); ty++) {
      const file = `${world}${build}/tiles/${tileKey(tx, ty)}.bin`
      if (existsSync(file))
        traffic.addTile(tileKey(tx, ty), buildLinks(decodeTile(gunzipSync(readFileSync(file)))))
    }
  return traffic
}

export interface Report {
  readonly vehicles: number
  readonly kinds: Record<string, number>
  /** Share of all vehicles that overlap another one, that don't move, and that wait for longer than a red light. */
  readonly overlapping: number
  readonly standing: number
  readonly stuck: number
  /** Kilometres per hour, on average. */
  readonly speed: number
  readonly redLights: number
  readonly stops: number
  /** Movements that no real vehicle can do: spinning around, jumping, or driving backwards. */
  readonly jerks: number
  /** Milliseconds of work for one step. */
  readonly cost: number
  /** Where something went wrong. */
  readonly places: string[]
}

/** Two vehicles touch when a circle of one of them lies inside the other. 10 cm are forgiven. */
const touching = (a: Vehicle, b: Vehicle): boolean => {
  if (Math.hypot(a.x - b.x, a.y - b.y) > a.reach + b.reach || Math.abs(a.up - b.up) > 2)
    return false
  for (let i = 0; i < a.circles.length; i += 2)
    if (touchBox(b.pose, b.type, a.circles[i] ?? 0, a.circles[i + 1] ?? 0, a.half - 0.1))
      return true
  return false
}

/** What looked broken in one step. This is what the owner saw as glitching vehicles. */
function jerk({ kind, pose, before, speed }: Vehicle): string[] {
  const [dx, dy] = [pose.x - before.x, pose.y - before.y]
  const [moved, turned] = [Math.hypot(dx, dy), Math.abs(pose.heading - before.heading)]
  const forward = dx * Math.sin(pose.heading) + dy * Math.cos(pose.heading)
  const what = [
    turned > 0.1 && 'spins',
    moved > speed * TRAFFIC.step * 1.5 + 0.03 && 'jumps',
    moved > 0.03 && forward < 0 && 'drives backwards',
  ].filter((name) => name !== false)
  return what.map((name) => `${kind} ${name} at ${pose.x.toFixed(0)} ${pose.y.toFixed(0)}`)
}

/** Watches for `seconds` after a minute of warming up. */
export function watch(x: number, y: number, seconds: number): Report {
  const traffic = trafficAt(x, y)
  const view = { x, y, distance: 100, eye: { x, y }, you: null }
  const pass = (steps: number, each: (step: number) => void): void => {
    for (let i = 0; i < steps; i++) {
      traffic.update(TRAFFIC.step, view)
      each(i)
    }
  }
  pass(60 / TRAFFIC.step, () => undefined)
  let [seen, overlapping, standing, stuck, speed, redLights, stops] = [0, 0, 0, 0, 0, 0, 0]
  const places = new Set<string>()
  const jerks: string[] = []
  const touched = new Map<string, number>()
  const start = performance.now()
  let checking = 0
  pass(seconds / TRAFFIC.step, (step) => {
    const from = performance.now()
    const { vehicles } = traffic
    for (const vehicle of vehicles) {
      const { pose, before, reach, type } = vehicle
      const front = type.wheelbase / 2 + type.nose
      if (vehicle.age > 0.1) jerks.push(...jerk(vehicle))
      for (const s of signals) {
        // What counts is the moment when the front passes the line where they stop, a metre before the light.
        const far = (p: Pose): number =>
          (p.x - s.x) * Math.sin(s.heading) + (p.y - s.y) * Math.cos(s.heading) + front + 1
        // The underpass below the lights of ساحة التحرير has none.
        if (Math.hypot(pose.x - s.x, pose.y - s.y) > s.half + reach || pose.up < -0.5) continue
        if (far(before) > 0 || far(pose) <= 0 || Math.cos(pose.heading - s.heading) < 0.8) continue
        if (traffic.lightOf(s) === 'red') redLights++
        else stops++
      }
    }
    if (step % 15 === 0) {
      seen += vehicles.length
      vehicles.forEach((a, i) => {
        speed += a.speed
        if (a.speed < 0.2) standing++
        if (a.still > 45) {
          stuck++
          places.add(`${a.kind} ${a.stretch.leg.link.kind} ${a.x.toFixed(0)} ${a.y.toFixed(0)}`)
        }
        const other = vehicles.find((b, j) => j !== i && touching(a, b))
        if (!other) return
        overlapping++
        const where = `${a.kind} and ${other.kind} at ${a.x.toFixed(0)} ${a.y.toFixed(0)}`
        touched.set(where, (touched.get(where) ?? 0) + 1)
      })
    }
    checking += performance.now() - from
  })
  const kinds = Object.fromEntries(
    VEHICLES.map((kind) => [kind, traffic.vehicles.filter((v) => v.kind === kind).length]),
  )
  return {
    ...{ vehicles: traffic.vehicles.length, kinds, redLights, stops, jerks: jerks.length },
    ...{ overlapping: overlapping / seen, standing: standing / seen, stuck: stuck / seen },
    speed: (speed / seen) * 3.6,
    cost: (performance.now() - start - checking) / (seconds / TRAFFIC.step),
    places: [
      ...jerks.slice(0, 5),
      ...[...places].map((place) => `stuck: ${place}`),
      ...[...touched].sort((a, b) => b[1] - a[1]).map(([where, n]) => `${n} times ${where}`),
    ],
  }
}

/** Watches one place for a minute, prints what happened and fails when it doesn't look like good traffic. */
export function expectGoodTraffic(name: string, x: number, y: number): void {
  const { kinds, places, ...numbers } = watch(x, y, 60)
  const list = Object.entries(numbers).map(([what, value]) => `${what} ${value.toFixed(3)}`)
  console.log(
    `${name}: ${list.join(', ')}\n  ${JSON.stringify(kinds)}\n  ${places.slice(0, 8).join('\n  ')}`,
  )
  expect(numbers.vehicles).toBeGreaterThan(20)
  expect(numbers.jerks).toBe(0)
  expect(numbers.overlapping).toBeLessThan(0.005)
  expect(numbers.stuck).toBeLessThan(0.05)
  expect(numbers.redLights).toBeLessThanOrEqual(numbers.stops * 0.05)
}
