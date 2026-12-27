import { at } from '../../src/shared/outline.ts'
import type { Coordinates } from '../../src/shared/tile.ts'

/** Metres between two places where the distance to the houses is measured. */
const STEP = 4
/** No house within this distance means that a side street opens here. */
const REACH = 13
/**
 * Metres over which measurements are averaged. A long way, because rails run straight past a house that stands further
 * back than the others.
 */
const SMOOTH = 260
/** Metres over which corners of the line are rounded, because a tram can't turn on the spot. */
const ROUND = 26
/** The line moves at most this far, and not at all where it ends. */
const MOST = 2.5
const FADE = 16

interface Stop {
  readonly x: number
  readonly y: number
  readonly along: number
  /** Points to the left side of the street. */
  readonly leftX: number
  readonly leftY: number
}

function stopsAlong(points: Coordinates): Stop[] {
  const stops: Stop[] = []
  let start = 0
  for (let i = 0; i + 3 < points.length; i += 2) {
    const [ax = 0, ay = 0, bx = 0, by = 0] = points.slice(i, i + 4)
    const length = Math.hypot(bx - ax, by - ay)
    if (length < 0.01) continue
    const count = Math.max(1, Math.ceil(length / STEP))
    const last = i + 5 >= points.length
    for (let k = 0; k < count + (last ? 1 : 0); k++) {
      const t = k / count
      stops.push({
        ...{ x: ax + (bx - ax) * t, y: ay + (by - ay) * t, along: start + length * t },
        ...{ leftX: -(by - ay) / length, leftY: (bx - ax) / length },
      })
    }
    start += length
  }
  return stops
}

/** Metres from a point to the first wall in one direction, or null when nothing is near. */
function toWall(
  { x, y }: Stop,
  dx: number,
  dy: number,
  outlines: readonly Coordinates[],
): number | null {
  let nearest = REACH
  for (const ring of outlines)
    for (let i = 0; i < ring.length; i += 2) {
      const [px, py] = [at(ring, i) - x, at(ring, i + 1) - y]
      const [wx, wy] = [at(ring, i + 2) - at(ring, i), at(ring, i + 3) - at(ring, i + 1)]
      const cross = dx * wy - dy * wx
      if (Math.abs(cross) < 1e-9) continue
      const metres = (px * wy - py * wx) / cross
      const along = (px * dy - py * dx) / cross
      if (metres > 0 && metres < nearest && along >= 0 && along <= 1) nearest = metres
    }
  return nearest < REACH ? nearest : null
}

/** Every point becomes the average of its surroundings. Both ends stay where they are. */
const rounded = (
  line: readonly { readonly x: number; readonly y: number; readonly along: number }[],
  total: number,
): number[] =>
  line.flatMap(({ along }) => {
    const reach = Math.min(ROUND / 2, along, total - along)
    const near = line.filter((other) => Math.abs(other.along - along) <= reach + 1e-6)
    const sum = near.reduce((all, { x, y }) => ({ x: all.x + x, y: all.y + y }), { x: 0, y: 0 })
    return [sum.x / near.length, sum.y / near.length]
  })

export interface MiddleLine {
  readonly points: number[]
  /** Metres between the houses on both sides, where the street is narrow. */
  readonly between: number
}

/**
 * Moves the line of a street to the middle between its houses.
 *
 * On the map somebody drew both by hand, so a line can lie one or two metres beside the middle. Nobody notices that on
 * a map, but in the game one side of the street would be twice as wide as the other.
 */
export function toMiddle(points: Coordinates, outlines: readonly Coordinates[]): MiddleLine {
  const stops = stopsAlong(points)
  const total = stops.at(-1)?.along ?? 0
  const measured = stops.flatMap((stop) => {
    const left = toWall(stop, stop.leftX, stop.leftY, outlines)
    const right = toWall(stop, -stop.leftX, -stop.leftY, outlines)
    return left === null || right === null ? [] : [{ along: stop.along, left, right }]
  })
  if (measured.length === 0) return { points: [...points], between: Infinity }
  const shift = (along: number): number => {
    const near = measured.map((m) => ({
      weight: Math.exp(-(((m.along - along) / (SMOOTH / 2)) ** 2)),
      off: (m.left - m.right) / 2,
    }))
    const sum = near.reduce((all, { weight }) => all + weight, 0)
    if (sum < 1e-6) return 0
    const off = near.reduce((all, n) => all + n.off * n.weight, 0) / sum
    const free = Math.min(1, along / FADE, (total - along) / FADE)
    return Math.max(-MOST, Math.min(MOST, off)) * free * free * (3 - 2 * free)
  }
  const widths = measured.map(({ left, right }) => left + right).sort((a, b) => a - b)
  const moved = stops.map((stop) => {
    const by = shift(stop.along)
    return { x: stop.x + stop.leftX * by, y: stop.y + stop.leftY * by, along: stop.along }
  })
  return {
    points: rounded(moved, total),
    between: widths[Math.floor(widths.length * 0.1)] ?? Infinity,
  }
}
