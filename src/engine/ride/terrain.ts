import { PAVEMENT_WIDTH, LAYERS } from '@/config/city.ts'
import { BIKE, CLICK, ROAD_SEARCH } from '@/config/ride.ts'
import { ROAD, type RideData } from './ride-data.ts'
import { visitNear, type SegmentGrid } from './segment-grid.ts'

export interface Footing {
  readonly height: number
  readonly on: 'road' | 'pavement' | 'soft'
}

/** A wall that something round has run into. The normal points away from the wall. */
export interface Touch {
  readonly normalX: number
  readonly normalY: number
  /** Metres to move along the normal until nothing touches any more. */
  readonly depth: number
}

/** What the motorcycle needs to know about the world. Tests bring their own. */
export interface Terrain {
  /** `near` is the height of the bike, because streets can lie above each other. */
  footing(x: number, y: number, near: number): Footing
  /** The deepest wall inside a circle. `fromX` and `fromY` say on which side of a wall the circle belongs. */
  touch(
    x: number,
    y: number,
    radius: number,
    low: number,
    high: number,
    fromX: number,
    fromY: number,
  ): Touch | null
}

/** A place on a street, ready to ride. */
export interface RoadSpot {
  readonly x: number
  readonly y: number
  /** Height of the street, because bridges and underpasses lie above each other. */
  readonly up: number
  readonly heading: number
}

/** Metres from its edge over which one ramp blends into another one that lies almost at the same height. */
const BLEND = 1.5
/** Surfaces further apart than this are different levels and not two lanes that overlap. */
const SAME_LEVEL = 0.5

/** Streets above each other at one point. Finds the height that a wheel stands on. */
class Surfaces {
  private readonly within: { readonly height: number; readonly margin: number }[] = []
  private closest = Infinity
  private readonly near: number

  constructor(near: number) {
    this.near = near
  }

  get empty(): boolean {
    return this.closest === Infinity
  }

  /** `margin` is how far the point lies inside the edge of this street. */
  add(height: number, margin: number): void {
    if (height <= this.near + BIKE.step) this.within.push({ height, margin })
    if (Math.abs(height - this.near) < Math.abs(this.closest - this.near)) this.closest = height
  }

  /** The highest one that a wheel can climb, because that is the one you see. */
  get reached(): number {
    const top = this.within.reduce((most, { height }) => Math.max(most, height), -Infinity)
    const level = this.within.filter(({ height }) => height > top - SAME_LEVEL)
    if (level.length < 2) return top
    // On the map, two lanes that join often overlap with an edge of a few centimetres between them.
    const base = level.reduce((least, { height }) => Math.min(least, height), Infinity)
    return level.reduce((most, { height, margin }) => {
      const share = Math.min(1, margin / BLEND)
      return Math.max(most, base + (height - base) * share * share * (3 - 2 * share))
    }, base)
  }

  /** When all of them are out of reach, the closest one. */
  get best(): number {
    const { reached } = this
    return reached > -Infinity ? reached : this.closest
  }
}

/** A street this close in height to a clicked point is the one that was meant. */
const SAME_HEIGHT = 1.2

/**
 * The place on a street that belongs to a point. It keeps its distance from the middle of the street, and it faces
 * the way that traffic goes on that side: Iraq drives on the right.
 */
export function spotOnRoad(
  grids: readonly SegmentGrid[],
  { x, y, up }: { readonly x: number; readonly y: number; readonly up: number },
  tolerance: number,
  heading: number,
  sameHeight: number,
): RoadSpot | null {
  let best = tolerance
  let spot: RoadSpot | null = null
  for (const grid of grids)
    visitNear(grid, x, y, (i) => {
      const at = (offset: number): number => grid.items[i + offset] ?? 0
      const code = at(7)
      if (!(code & ROAD.firm)) return
      const [dx, dy] = [at(2) - at(0), at(3) - at(1)]
      const length = Math.hypot(dx, dy) || 1
      const along = Math.max(
        0,
        Math.min(1, ((x - at(0)) * dx + (y - at(1)) * dy) / (length * length)),
      )
      const [px, py] = [at(0) + dx * along, at(1) + dy * along]
      const half = at(6)
      // Negative inside the street: the further inside, the better.
      const outside = Math.hypot(px - x, py - y) - half
      const height = at(4) + (at(5) - at(4)) * along
      if (outside >= best || Math.abs(height - up) > sameHeight) return
      best = outside
      const [fx, fy] = [dx / length, dy / length]
      const forward = Math.atan2(fx, fy)
      const right = (x - px) * fy - (y - py) * fx
      const middle = Math.abs(right) < CLICK.edge
      const against = middle ? Math.cos(forward - heading) < 0 : right < 0
      const room = Math.max(0, half - CLICK.edge)
      const aside = Math.max(-room, Math.min(room, right))
      spot = {
        x: px + fy * aside,
        y: py - fx * aside,
        up: height,
        heading: !(code & ROAD.oneway) && against ? forward + Math.PI : forward,
      }
    })
  return spot
}

/** Reads the streets and walls of all tiles that are loaded. */
export class CityTerrain implements Terrain {
  private readonly tiles: () => Iterable<RideData>

  constructor(tiles: () => Iterable<RideData>) {
    this.tiles = tiles
  }

  footing(x: number, y: number, near: number): Footing {
    /** Sloped roads that lie under this point. */
    const beside = new Surfaces(near)
    /** The nearest end of a road. It only counts in the gap on the outside of a bend, where nothing else is. */
    let end = { away: Infinity, height: Infinity }
    let street = -Infinity
    let pavement = false
    let firm = false
    let open = false
    for (const { roads } of this.tiles()) {
      visitNear(roads, x, y, (i) => {
        const { items } = roads
        const half = items[i + 6] ?? 0
        const code = items[i + 7] ?? 0
        const [along, away] = this.project(items, i, x, y)
        if (code & ROAD.walk) {
          pavement ||= away < half
          return
        }
        if (code & ROAD.sloped) {
          const [from, to] = [items[i + 4] ?? 0, items[i + 5] ?? 0]
          const place = this.across(items, i, x, y)
          if (place && place.aside < half) {
            beside.add(from + (to - from) * place.along, half - place.aside)
            if (code & ROAD.sunken) open = true
            return
          }
          const height = from + (to - from) * along
          if (away < Math.min(half, end.away) && height <= near + BIKE.step) end = { away, height }
        }
        if (away >= half) {
          if (code & ROAD.pavement && away < half + PAVEMENT_WIDTH) pavement = true
          return
        }
        if (code & ROAD.sloped) return
        street = Math.max(street, items[i + 4] ?? 0)
        firm ||= (code & ROAD.firm) !== 0
      })
    }
    if (beside.empty && end.away < Infinity) beside.add(end.height, BLEND)
    // The ground is missing above an open underpass, and out of reach from inside a tunnel.
    if (!open && near > -1.4) {
      const onStreet = street > -Infinity
      // The pavement of one street ends where the surface of another one begins.
      const onRamp = Math.abs(beside.best) < 0.6
      const raised = !onStreet && !onRamp && pavement
      const ground = onStreet ? street : raised ? LAYERS.pavement : 0
      if (ground >= beside.reached)
        return { height: ground, on: firm ? 'road' : raised ? 'pavement' : 'soft' }
    }
    if (beside.empty) return { height: 0, on: 'soft' }
    return { height: beside.best, on: 'road' }
  }

  touch(
    x: number,
    y: number,
    radius: number,
    low: number,
    high: number,
    fromX: number,
    fromY: number,
  ): Touch | null {
    let found: Touch | null = null
    for (const { walls } of this.tiles())
      visitNear(walls, x, y, (i) => {
        const { items } = walls
        const [ax, ay, bx, by] = [
          items[i] ?? 0,
          items[i + 1] ?? 0,
          items[i + 2] ?? 0,
          items[i + 3] ?? 0,
        ]
        const [dx, dy] = [bx - ax, by - ay]
        const length = Math.hypot(dx, dy) || 1
        const along = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (length * length)))
        const between = (a: number, b: number): number =>
          (items[i + a] ?? 0) + ((items[i + b] ?? 0) - (items[i + a] ?? 0)) * along
        if (between(5, 7) < low || between(4, 6) > high) return
        const [awayX, awayY] = [x - ax - dx * along, y - ay - dy * along]
        const away = Math.hypot(awayX, awayY)
        if (away >= radius) return
        const inner = along > 0 && along < 1
        let [normalX, normalY, depth] = [awayX / (away || 1), awayY / (away || 1), radius - away]
        if (inner) {
          // On a straight wall the side where you came from decides, so nobody slips through at speed.
          const side = Math.sign((fromX - ax) * -dy + (fromY - ay) * dx) || 1
          ;[normalX, normalY] = [(-dy / length) * side, (dx / length) * side]
          depth = radius - (awayX * normalX + awayY * normalY)
        } else if (away < 1e-6) return
        if (!found || depth > found.depth) found = { normalX, normalY, depth }
      })
    return found
  }

  /** The street at exactly this place and height, or one within `tolerance` metres of it. */
  streetAt(
    place: { readonly x: number; readonly y: number; readonly up: number },
    tolerance: number,
    heading: number,
  ): RoadSpot | null {
    const grids = [...this.tiles()].map(({ roads }) => roads)
    return spotOnRoad(grids, place, tolerance, heading, SAME_HEIGHT)
  }

  /** Metres along a line of sight until the first building, or Infinity. */
  firstWall(
    eye: { readonly x: number; readonly y: number; readonly up: number },
    direction: { readonly x: number; readonly y: number; readonly up: number },
    most: number,
  ): number {
    let first = Infinity
    const flat = Math.hypot(direction.x, direction.y)
    const grids = [...this.tiles()].map(({ walls }) => walls)
    const look = (grid: SegmentGrid, i: number): void => {
      const at = (offset: number): number => grid.items[i + offset] ?? 0
      const [foot, top] = [at(4), at(5)]
      // Nobody means a railing, a river bank or a tree when there is a street right behind it.
      if (foot < -1 || top - foot < 2.5) return
      const [wx, wy] = [at(2) - at(0), at(3) - at(1)]
      if (Math.hypot(wx, wy) < 0.5) return
      const [px, py] = [at(0) - eye.x, at(1) - eye.y]
      const cross = direction.x * wy - direction.y * wx
      if (Math.abs(cross) < 1e-9) return
      const metres = (px * wy - py * wx) / cross
      const along = (px * direction.y - py * direction.x) / cross
      if (metres <= 0 || metres >= Math.min(first, most) || along < 0 || along > 1) return
      const height = eye.up + direction.up * metres
      if (height > foot && height < top) first = metres
    }
    const step = 8 / Math.max(flat, 0.01)
    for (let metres = 0; metres < Math.min(first, most) + step; metres += step)
      for (const grid of grids)
        visitNear(grid, eye.x + direction.x * metres, eye.y + direction.y * metres, (i) =>
          look(grid, i),
        )
    return first
  }

  /** The nearest street for vehicles, on the right-hand side, facing the way that is closest to `heading`. */
  nearestRoad(x: number, y: number, heading: number): RoadSpot | null {
    let best = ROAD_SEARCH
    let spot: RoadSpot | null = null
    for (const { roads } of this.tiles()) {
      const { items, stride } = roads
      for (let i = 0; i < items.length; i += stride) {
        const code = items[i + 7] ?? 0
        if (!(code & ROAD.start)) continue
        const [along, away] = this.project(items, i, x, y)
        if (away >= best) continue
        const [ax, ay, bx, by] = [
          items[i] ?? 0,
          items[i + 1] ?? 0,
          items[i + 2] ?? 0,
          items[i + 3] ?? 0,
        ]
        const forward = Math.atan2(bx - ax, by - ay)
        const oneway = (code & ROAD.oneway) !== 0
        const back = !oneway && Math.cos(forward - heading) < 0
        const direction = back ? forward + Math.PI : forward
        const half = items[i + 6] ?? 0
        const lane = oneway ? half * 0.35 : half * 0.5
        best = away
        spot = {
          up: items[i + 4] ?? 0,
          x: ax + (bx - ax) * along + Math.cos(direction) * lane,
          y: ay + (by - ay) * along - Math.sin(direction) * lane,
          heading: direction,
        }
      }
    }
    return spot
  }

  /** The place on a piece of road between the two lines where it begins and ends, or null outside of them. */
  private across(
    items: Float32Array,
    i: number,
    x: number,
    y: number,
  ): { along: number; aside: number } | null {
    const at = (offset: number): number => items[i + offset] ?? 0
    const after = (x - at(0)) * at(8) + (y - at(1)) * at(9)
    const before = (at(2) - x) * at(10) + (at(3) - y) * at(11)
    if (after < 0 || before < 0) return null
    const [dx, dy] = [at(2) - at(0), at(3) - at(1)]
    const aside = Math.abs((x - at(0)) * dy - (y - at(1)) * dx) / (Math.hypot(dx, dy) || 1)
    return { along: after / (after + before || 1), aside }
  }

  /** How far along a line the point lies, from 0 to 1, and how far away from it. */
  private project(items: Float32Array, i: number, x: number, y: number): [number, number] {
    const [ax, ay, bx, by] = [
      items[i] ?? 0,
      items[i + 1] ?? 0,
      items[i + 2] ?? 0,
      items[i + 3] ?? 0,
    ]
    const [dx, dy] = [bx - ax, by - ay]
    const along = Math.max(
      0,
      Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)),
    )
    return [along, Math.hypot(ax + dx * along - x, ay + dy * along - y)]
  }
}
