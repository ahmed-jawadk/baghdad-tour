import { DRIVING } from '@/config/traffic.ts'

/** A point of the line that somebody wants to follow, before its corners are made round. */
export interface Corner {
  readonly x: number
  readonly y: number
  readonly up: number
  /** Metres before and after the corner that the curve may use. 0 keeps it sharp. */
  readonly round: number
  /** Called with the place where the curve begins and where it ends. */
  readonly onCurve?: (from: number, to: number) => void
}

/** A place on a path, with the direction in which it goes on. */
export interface PathSpot {
  x: number
  y: number
  up: number
  /** One metre further along the path is this far to the east and to the north. */
  dirX: number
  dirY: number
}

interface PathPoint {
  readonly x: number
  readonly y: number
  readonly up: number
  readonly along: number
  /** The highest comfortable speed here. */
  readonly limit: number
}

/** The most of a straight piece that one curve may use, so that two curves never overlap. */
const SHARE = 0.46
const STRAIGHT = 0.035
/** Radians between two points of a curve. */
const FINE = 0.16
/** Metres before and after a point where the direction changes. */
const BLEND = 1.2

/**
 * The line that a vehicle drives along, as if on rails. It grows at the front while the vehicle chooses where to go
 * and is forgotten behind it. Corners become round curves, and every curve knows how fast you can take it.
 */
export class Path {
  private points: PathPoint[] = []
  /** The last corner. It can only become round when the next one is known. */
  private waiting: Corner | null = null

  /** How far the path is known. */
  get end(): number {
    return this.points.at(-1)?.along ?? 0
  }

  /** The last corner, and the point before it. */
  get tail(): { readonly before: PathPoint; readonly last: Corner } | null {
    const before = this.points.at(-1)
    return before && this.waiting ? { before, last: this.waiting } : null
  }

  add(corner: Corner): void {
    const { waiting } = this
    this.waiting = corner
    if (waiting) this.settle(waiting, corner)
  }

  /** Puts another corner in the place of the last one. */
  replaceLast(corner: Corner): void {
    this.waiting = corner
  }

  /** Nothing follows any more. */
  close(): void {
    const { waiting } = this
    this.waiting = null
    if (waiting) this.push(waiting.x, waiting.y, waiting.up, Infinity)
  }

  /** Forgets everything before a place. */
  forget(along: number): void {
    const keep = this.indexAt(along)
    if (keep > 8) this.points.splice(0, keep - 1)
  }

  at(along: number, out: PathSpot): PathSpot {
    const { points } = this
    const i = this.indexAt(along)
    const [a, b] = [points[i], points[i + 1]]
    if (!a || !b) return out
    const length = b.along - a.along || 1
    const t = Math.max(-1, Math.min(1.5, (along - a.along) / length))
    out.x = a.x + (b.x - a.x) * t
    out.y = a.y + (b.y - a.y) * t
    out.up = a.up + (b.up - a.up) * Math.max(0, Math.min(1, t))
    this.directionAt(i, along, out)
    return out
  }

  /** The direction turns smoothly from one piece to the next. Whoever drives beside the line would jump otherwise. */
  private directionAt(i: number, along: number, out: PathSpot): void {
    const [x, y] = this.pieceAt(i)
    const [a, b] = [this.points[i]?.along ?? 0, this.points[i + 1]?.along ?? 0]
    const reach = Math.min(BLEND, (b - a) / 2) || 1
    const [fromStart, toEnd] = [along - a, b - along]
    const atStart = fromStart < toEnd
    const share = 0.5 * (1 - Math.max(0, Math.min(1, (atStart ? fromStart : toEnd) / reach)))
    const [ox, oy] = share > 0 ? this.pieceAt(atStart ? i - 1 : i + 1, i) : [x, y]
    const [dx, dy] = [x + (ox - x) * share, y + (oy - y) * share]
    const length = Math.hypot(dx, dy)
    // Exactly turning back has no direction in between.
    out.dirX = length > 0.01 ? dx / length : x
    out.dirY = length > 0.01 ? dy / length : y
  }

  /** The direction of one piece, or of another one when it doesn't exist. */
  private pieceAt(i: number, otherwise = i): readonly [number, number] {
    const [a, b] = [this.points[i], this.points[i + 1]]
    if (!a || !b) return otherwise === i ? [0, 1] : this.pieceAt(otherwise)
    const length = b.along - a.along || 1
    return [(b.x - a.x) / length, (b.y - a.y) / length]
  }

  /**
   * Many places at equal distances, written into `out` with four numbers each: x, y and the direction there. It walks
   * along the path instead of searching for every place.
   */
  sample(from: number, step: number, count: number, out: Float64Array): void {
    const { points } = this
    let i = this.indexAt(from)
    for (let k = 0; k < count; k++) {
      const along = from + k * step
      while (i + 2 < points.length && (points[i + 1]?.along ?? Infinity) <= along) i++
      const [a, b] = [points[i], points[i + 1]]
      if (!a || !b) return
      const length = b.along - a.along || 1
      const [dx, dy] = [(b.x - a.x) / length, (b.y - a.y) / length]
      out[k * 4] = a.x + dx * (along - a.along)
      out[k * 4 + 1] = a.y + dy * (along - a.along)
      out[k * 4 + 2] = dx
      out[k * 4 + 3] = dy
    }
  }

  /** The speed that still lets you slow down in time for every curve ahead. */
  allowed(from: number, to: number, brake: number): number {
    let lowest = Infinity
    for (let i = this.indexAt(from); i < this.points.length; i++) {
      const point = this.points[i]
      if (!point || point.along > to) break
      if (point.limit === Infinity) continue
      const ahead = Math.max(0, point.along - from)
      lowest = Math.min(lowest, Math.sqrt(point.limit ** 2 + 2 * brake * ahead))
    }
    return lowest
  }

  /** The radius of the tightest curve between two places, or Infinity. */
  tightest(from: number, to: number): number {
    let lowest = Infinity
    for (let i = this.indexAt(from); i < this.points.length; i++) {
      const point = this.points[i]
      if (!point || point.along > to) break
      if (point.along >= from) lowest = Math.min(lowest, point.limit)
    }
    return lowest ** 2 / DRIVING.corner
  }

  /** Points between two places, as a list of x and y. */
  line(from: number, to: number, step: number): number[] {
    const spot = { x: 0, y: 0, up: 0, dirX: 0, dirY: 0 }
    const count = Math.max(1, Math.ceil((to - from) / step))
    return Array.from({ length: count + 1 }, (_, i) => {
      this.at(from + ((to - from) * i) / count, spot)
      return [spot.x, spot.y]
    }).flat()
  }

  /** The place on the path that is closest to a point. */
  nearest(x: number, y: number, from: number, to: number): number {
    let [best, place] = [Infinity, from]
    for (let i = this.indexAt(from); i + 1 < this.points.length; i++) {
      const [a, b] = [this.points[i], this.points[i + 1]]
      if (!a || !b || a.along > to) break
      const [dx, dy] = [b.x - a.x, b.y - a.y]
      const t = Math.max(
        0,
        Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)),
      )
      const away = Math.hypot(a.x + dx * t - x, a.y + dy * t - y)
      if (away < best) [best, place] = [away, a.along + (b.along - a.along) * t]
    }
    return Math.max(from, Math.min(to, place))
  }

  private indexAt(along: number): number {
    const { points } = this
    let [low, high] = [0, points.length - 2]
    while (low < high) {
      const middle = (low + high + 1) >> 1
      if ((points[middle]?.along ?? 0) <= along) low = middle
      else high = middle - 1
    }
    return Math.max(0, low)
  }

  private push(x: number, y: number, up: number, limit: number): void {
    const last = this.points.at(-1)
    const away = last ? Math.hypot(x - last.x, y - last.y) : 0
    if (last && away < 0.02) return
    this.points.push({ x, y, up, along: (last?.along ?? 0) + away, limit })
  }

  private settle(corner: Corner, next: Corner): void {
    const before = this.points.at(-1)
    const { x, y, up, round, onCurve } = corner
    const [inX, inY] = before ? [x - before.x, y - before.y] : [0, 0]
    const [outX, outY] = [next.x - x, next.y - y]
    const [come, go] = [Math.hypot(inX, inY), Math.hypot(outX, outY)]
    const angle =
      come > 0.02 && go > 0.02
        ? Math.abs(Math.atan2(inX * outY - inY * outX, inX * outX + inY * outY))
        : 0
    // `before` may already lie at the end of the last curve, so all of what is left could be used. A little stays straight.
    const [start, stop] = [Math.min(round, come * 0.9), Math.min(round, go * SHARE)]
    if (angle < STRAIGHT || !before || Math.min(start, stop) < 0.05) {
      this.push(x, y, up, Infinity)
      onCurve?.(this.end, this.end)
      return
    }
    const mix = (a: number, b: number, share: number): number => a + (b - a) * share
    const [ax, ay, aUp] = [
      mix(x, before.x, start / come),
      mix(y, before.y, start / come),
      mix(up, before.up, start / come),
    ]
    const [bx, by, bUp] = [
      mix(x, next.x, stop / go),
      mix(y, next.y, stop / go),
      mix(up, next.up, stop / go),
    ]
    const radius = Math.min(start, stop) / Math.tan(Math.min(angle, 3) / 2)
    const limit = Math.max(1, Math.sqrt(DRIVING.corner * radius))
    const count = Math.max(2, Math.min(14, Math.ceil(angle / FINE)))
    this.push(ax, ay, aUp, limit)
    const from = this.end
    for (let i = 1; i <= count; i++) {
      const t = i / count
      const curve = (a: number, b: number, c: number): number => mix(mix(a, b, t), mix(b, c, t), t)
      this.push(curve(ax, x, bx), curve(ay, y, by), curve(aUp, up, bUp), limit)
    }
    onCurve?.(from, this.end)
  }
}
