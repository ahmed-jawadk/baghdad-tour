/** Metres east and north of the middle of the tower. */
export type Point = readonly [east: number, north: number]

/** One white blade of the tower. Its outer face runs from `from` to `to`, clockwise seen from above. */
interface Blade {
  readonly from: Point
  readonly to: Point
  /** A corner of the tower. It never splits in two. */
  readonly corner?: true
}

/**
 * The blades, clockwise from the right-hand end of the glass front at the river. Somebody drew every one of them on
 * the map: ways 1061267571 to 1061267592. All look the same way, so from one side you see only white walls, and from
 * the other side glass between narrow edges.
 */
export const BLADES: readonly Blade[] = [
  { from: [7.8, 21.9], to: [7.1, 20.7], corner: true },
  { from: [14.6, 19.5], to: [12.6, 16] },
  { from: [19.2, 14.9], to: [16.6, 10.6] },
  { from: [22.3, 9.8], to: [19.2, 4.4] },
  { from: [23.7, 4], to: [20.1, -2.1] },
  { from: [23.6, -2.1], to: [18.9, -10.3], corner: true },
  { from: [16.9, -8], to: [13.1, -14.6] },
  { from: [10, -12.2], to: [6.6, -18.1] },
  { from: [2.5, -15], to: [-0.2, -19.8] },
  { from: [-5.5, -16.8], to: [-7.7, -20.6] },
  { from: [-15.6, -17.8], to: [-13.5, -14.2] },
  { from: [-20.1, -13.2], to: [-17.4, -8.5] },
  { from: [-23, -8.1], to: [-19.8, -2.5] },
  { from: [-24.5, -2.4], to: [-20.8, 4] },
  { from: [-24.4, 3.7], to: [-19.7, 11.9], corner: true },
]

/** Heights in metres. 170 m is from two sources, all others are read from the architects' pictures. */
export const UP = {
  foot: 12,
  /** Where the white foot ends and the lower windows begin, and where they are as wide as they get. */
  lower: 30,
  open: 50,
  /** The tips of the upper windows. */
  tips: 55,
  /** Where the blades stop to split, so that only the upper windows are left. */
  blades: 92,
  /** The blades bend inwards below the roof. */
  bend: 165,
  top: 170,
  /** The glass front at the river: its tip, and where it has its full width. */
  point: 19,
  front: 53,
} as const

/** How wide the tower is, as a share of its widest part. Measured in the picture from the river. */
const WIDTHS = [
  [12, 0.675],
  [34, 0.775],
  [47, 0.85],
  [69, 0.93],
  [92, 0.99],
  [105, 1],
] as const

/** Metres from the middle to the edge of the round foot, before it gets narrower. */
const ROUND = 23
/** How round the foot is: 0 keeps all blades, 1 is a smooth circle. */
const ROUNDEST = 0.86

export const mix = (a: number, b: number, share: number): number => a + (b - a) * share
export const between = (a: Point, b: Point, share: number): Point => [
  mix(a[0], b[0], share),
  mix(a[1], b[1], share),
]
/** 0 below `low`, 1 above `high`, and a soft curve between them. */
export const rising = (low: number, high: number, value: number): number => {
  const share = Math.min(1, Math.max(0, (value - low) / (high - low)))
  return share * share * (3 - 2 * share)
}

function widthAt(up: number): number {
  const next = WIDTHS.findIndex(([height]) => height > up)
  if (next === 0) return WIDTHS[0][1]
  const [low, high] = [WIDTHS[next - 1], WIDTHS[next]]
  const wide = low && high ? mix(low[1], high[1], (up - low[0]) / (high[0] - low[0])) : 1
  const radius = UP.top - UP.bend
  const bent = Math.max(0, up - UP.bend)
  return wide * (1 - (radius - Math.sqrt(Math.max(0, radius ** 2 - bent ** 2))) / ROUND)
}

/** What lies between two corners of the tower. */
export type Kind = 'blade' | 'window' | 'split' | 'front'

export interface Side {
  readonly kind: Kind
  readonly from: Point
  readonly to: Point
  /** The second half of a blade. */
  readonly second?: true
}

const minus = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1]]
const moved = (a: Point, way: Point, share: number): Point => [
  a[0] + way[0] * share,
  a[1] + way[1] * share,
]

/**
 * The outline of the tower at one height, always with the same number of sides. On the way down, the windows between
 * two blades become narrower until the blades meet, and a new window opens in the middle of every blade.
 */
export function outlineAt(up: number): Side[] {
  const split = 1 - rising(UP.tips, UP.blades, up)
  const wide = widthAt(up)
  const round = (1 - rising(UP.foot, UP.open, up)) * ROUNDEST
  const place = (point: Point): Point => {
    const away = Math.hypot(...point) || 1
    const size = wide * mix(1, ROUND / away, round)
    return [point[0] * size, point[1] * size]
  }
  const count = BLADES.length
  const ends = BLADES.map((blade, k) => {
    const [before, after] = [BLADES[(k + count - 1) % count], BLADES[(k + 1) % count]]
    if (blade.corner || !before || !after) return blade
    // Next to a corner, the blade has to close the whole window alone.
    const [left, right] = [before.corner ? split : split / 2, after.corner ? split : split / 2]
    return {
      from: moved(blade.from, minus(blade.from, before.to), -left),
      to: moved(blade.to, minus(after.from, blade.to), right),
      // The two halves keep their direction, so the window between them looks the same way as the others.
      half: [(blade.to[0] - blade.from[0]) / 2, (blade.to[1] - blade.from[1]) / 2] as const,
    }
  })
  return ends.flatMap((blade, k): Side[] => {
    const next = ends[(k + 1) % count] ?? blade
    const half = 'half' in blade ? blade.half : null
    const [a, d] = [blade.from, blade.to]
    const [b, c] = half
      ? [moved(a, half, 1), moved(d, half, -1)]
      : [between(a, d, 0.5), between(a, d, 0.5)]
    const [pa, pb, pc, pd, pn] = [a, b, c, d, next.from].map(place) as [
      Point,
      Point,
      Point,
      Point,
      Point,
    ]
    return [
      { kind: 'blade', from: pa, to: pb },
      { kind: 'split', from: pb, to: pc },
      { kind: 'blade', from: pc, to: pd, second: true },
      { kind: k === count - 1 ? 'front' : 'window', from: pd, to: pn },
    ]
  })
}
