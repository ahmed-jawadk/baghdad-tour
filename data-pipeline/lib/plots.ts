import polygonClipping, { type Pair, type Polygon, type Ring } from 'polygon-clipping'

export interface PlotOptions {
  /** Wanted plot size in square metres. */
  readonly targetArea: number
  readonly random: () => number
}

interface Frame {
  readonly origin: Pair
  readonly along: Pair
  readonly length: number
  readonly depth: number
}

const MIN_PLOT_AREA = 30
const MIN_FRONT = 5
/** Below this share of its bounding rectangle a block is L-shaped or curved, so we cut it before making rows. */
const REGULAR_SHAPE = 0.72
const LONGEST_ROW = 260

export function ringArea(ring: Ring): number {
  let sum = 0
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i] as Pair
    const b = ring[(i + 1) % ring.length] as Pair
    sum += a[0] * b[1] - b[0] * a[1]
  }
  return Math.abs(sum) / 2
}

export const polygonArea = (polygon: Polygon): number =>
  polygon.reduce((sum, ring, i) => sum + (i === 0 ? ringArea(ring) : -ringArea(ring)), 0)

function perimeter(ring: Ring): number {
  return ring.reduce((sum, a, i) => {
    const b = ring[(i + 1) % ring.length] as Pair
    return sum + Math.hypot(b[0] - a[0], b[1] - a[1])
  }, 0)
}

function convexHull(points: readonly Pair[]): Pair[] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const half = (list: readonly Pair[]): Pair[] => {
    const hull: Pair[] = []
    for (const p of list) {
      while (hull.length >= 2) {
        const a = hull[hull.length - 2] as Pair
        const b = hull[hull.length - 1] as Pair
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break
        hull.pop()
      }
      hull.push(p)
    }
    hull.pop()
    return hull
  }
  return [...half(sorted), ...half(sorted.reverse())]
}

/** The smallest rectangle around a shape, turned so that `along` follows its longer side. */
export function smallestRectangle(ring: Ring): Frame {
  const hull = convexHull(ring)
  let best: Frame | null = null
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i] as Pair
    const b = hull[(i + 1) % hull.length] as Pair
    const size = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (size < 1e-6) continue
    const u: Pair = [(b[0] - a[0]) / size, (b[1] - a[1]) / size]
    const us = hull.map((p) => p[0] * u[0] + p[1] * u[1])
    const vs = hull.map((p) => -p[0] * u[1] + p[1] * u[0])
    const [u0, u1, v0, v1] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)]
    const [length, depth] = [u1 - u0, v1 - v0]
    if (best && length * depth >= best.length * best.depth) continue
    const corner = (cu: number, cv: number): Pair => [cu * u[0] - cv * u[1], cu * u[1] + cv * u[0]]
    best =
      length >= depth
        ? { origin: corner(u0, v0), along: u, length, depth }
        : { origin: corner(u1, v0), along: [-u[1], u[0]], length: depth, depth: length }
  }
  if (!best) throw new Error('Shape has no size')
  return best
}

/** Cuts out the part of a shape between two distances along and across its frame. */
function cut(
  shape: Polygon,
  frame: Frame,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
): Polygon[] {
  const { origin, along } = frame
  const at = (u: number, v: number): Pair => [
    origin[0] + u * along[0] - v * along[1],
    origin[1] + u * along[1] + v * along[0],
  ]
  const window: Ring = [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1), at(u0, v0)]
  return polygonClipping.intersection([shape], [window])
}

/** Evenly spaced cuts, each moved a little, so that plots don't look like a printed grid. */
function cuts(length: number, count: number, random: () => number, wobble: number): number[] {
  const step = length / count
  return Array.from({ length: count + 1 }, (_, i) =>
    i === 0 ? -1 : i === count ? length + 1 : (i + (random() - 0.5) * wobble) * step,
  )
}

/**
 * Divides a street block into plots, the way most Baghdad blocks are laid out:
 * rows of plots standing back to back, each with its short side on the street.
 */
export function makePlots(block: Polygon, options: PlotOptions): Polygon[] {
  const outer = block[0]
  if (!outer) return []
  const area = polygonArea(block)
  if (area < MIN_PLOT_AREA) return []
  const { targetArea, random } = options
  if (area < targetArea * 1.5) return isUsable(block) ? [block] : []

  const frame = smallestRectangle(outer)
  const irregular = area / (frame.length * frame.depth) < REGULAR_SHAPE && area > targetArea * 3
  if (irregular || frame.length > LONGEST_ROW) {
    const middle = frame.length * (0.45 + random() * 0.1)
    return [
      ...cut(block, frame, -1, middle, -1, frame.depth + 1),
      ...cut(block, frame, middle, frame.length + 1, -1, frame.depth + 1),
    ].flatMap((part) => makePlots(part, options))
  }

  const wantedDepth = Math.sqrt(targetArea * 1.8)
  const rowCount = Math.max(1, Math.round(frame.depth / wantedDepth))
  const rowCuts = cuts(frame.depth, rowCount, random, 0.06)
  const front = Math.max(MIN_FRONT, targetArea / (frame.depth / rowCount))
  const plots: Polygon[] = []
  for (let r = 0; r < rowCount; r++) {
    const rows = cut(
      block,
      frame,
      -1,
      frame.length + 1,
      rowCuts[r] as number,
      rowCuts[r + 1] as number,
    )
    const plotCuts = cuts(frame.length, Math.max(1, Math.round(frame.length / front)), random, 0.24)
    for (const row of rows) {
      for (let c = 0; c + 1 < plotCuts.length; c++) {
        plots.push(
          ...cut(row, frame, plotCuts[c] as number, plotCuts[c + 1] as number, -1, frame.depth + 1),
        )
      }
    }
  }
  return plots.filter(isUsable)
}

/** Drops slivers that are too small or too thin to be a building. */
function isUsable(plot: Polygon): boolean {
  const outer = plot[0]
  if (!outer) return false
  const area = polygonArea(plot)
  return area >= MIN_PLOT_AREA && (4 * area) / perimeter(outer) >= 4
}
