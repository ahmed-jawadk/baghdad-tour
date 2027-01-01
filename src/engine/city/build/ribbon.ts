import type { Coordinates } from '@/shared/tile.ts'

/** One place along a road, with the direction to its left side. */
export interface RibbonStop {
  readonly x: number
  readonly y: number
  readonly height: number
  /** Metres from the start of the road piece. */
  readonly along: number
  /** Points to the left. Longer than 1 in bends, so the road keeps its width. */
  readonly leftX: number
  readonly leftY: number
}

/** The most a sharp bend may stretch the outside corner. */
const SHARPEST = 2

/** Turns the middle line of a road into stops that can carry a surface, a kerb or a railing at any distance from the middle. */
export function ribbon(points: Coordinates, heights: readonly number[] | null): RibbonStop[] {
  const clean: { x: number; y: number; height: number }[] = []
  for (let i = 0; i + 1 < points.length; i += 2) {
    const [x, y] = [points[i] ?? 0, points[i + 1] ?? 0]
    const last = clean.at(-1)
    if (!last || Math.hypot(x - last.x, y - last.y) > 0.05)
      clean.push({ x, y, height: heights?.[i / 2] ?? 0 })
  }
  const stops: RibbonStop[] = []
  let along = 0
  clean.forEach((point, i) => {
    const before = clean[i - 1]
    const after = clean[i + 1]
    const direction = (
      from: { x: number; y: number },
      to: { x: number; y: number },
    ): [number, number] => {
      const length = Math.hypot(to.x - from.x, to.y - from.y)
      return [(to.x - from.x) / length, (to.y - from.y) / length]
    }
    const come = before ? direction(before, point) : after ? direction(point, after) : [1, 0]
    const go = after ? direction(point, after) : come
    if (before) along += Math.hypot(point.x - before.x, point.y - before.y)
    const [ax = 0, ay = 0] = come
    const [bx = 0, by = 0] = go
    const scale = Math.min(SHARPEST, 1 / Math.max(0.01, (1 + ax * bx + ay * by) / 2))
    stops.push({
      ...point,
      along,
      leftX: (-(ay + by) / 2) * scale,
      leftY: ((ax + bx) / 2) * scale,
    })
  })
  return stops.length > 1 ? stops : []
}

/** A point beside the road. Positive distances are to the left. */
export const beside = (stop: RibbonStop, distance: number): [number, number] => [
  stop.x + stop.leftX * distance,
  stop.y + stop.leftY * distance,
]

/** A stop on the way from one to the next. `t` is 0 at the first one and 1 at the second. */
export function stopBetween(a: RibbonStop, b: RibbonStop, t: number): RibbonStop {
  const mix = (from: number, to: number): number => from + (to - from) * t
  return {
    x: mix(a.x, b.x),
    y: mix(a.y, b.y),
    height: mix(a.height, b.height),
    along: mix(a.along, b.along),
    leftX: mix(a.leftX, b.leftX),
    leftY: mix(a.leftY, b.leftY),
  }
}

/** Adds stops until none is further than `piece` metres from the next. */
export function divided(stops: readonly RibbonStop[], piece: number): RibbonStop[] {
  return stops.flatMap((stop, i) => {
    const next = stops[i + 1]
    if (!next) return [stop]
    const count = Math.max(1, Math.ceil((next.along - stop.along) / piece))
    return Array.from({ length: count }, (_, k) => stopBetween(stop, next, k / count))
  })
}
