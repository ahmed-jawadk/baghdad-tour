import { Clay, type Box } from '../clay.ts'
import { bar, curve, type Region } from '../cloth.ts'
import { reliefOf } from '../relief.ts'
import type { Vec } from '../vector.ts'

/** No human body is needed for this one. */
export const BOOK_BODY = {} as const

/** Metres: the book of bronze below the feet of المتنبي. He stands on its high end, on the left. */
export const BOOK = { left: -2.15, right: 2.3, back: -0.95, front: 0.95, high: 1.42 } as const

const WHOLE: Box = [
  [-2.35, -0.06, -1.12],
  [2.5, 1.62, 1.12],
]

/** A smooth line through a few heights, from left to right. */
function profile(points: readonly (readonly [x: number, up: number])[]): (x: number) => number {
  const line = curve(
    points.map(([x, up]): Vec => [x, up, 0]),
    16,
  )
  return (x) => {
    const i = Math.max(
      1,
      line.findIndex(([at]) => at >= x),
    )
    const [a, b] = [line[i - 1] ?? line[0], line[i] ?? line.at(-1)]
    if (!a || !b) return 0
    return a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (x - a[0]) / (b[0] - a[0] || 1)))
  }
}

/** The open page falls from his feet to the right, with one soft hill on its way. */
const ridge = profile([
  [-2.2, 1.42],
  [-0.72, 1.42],
  [-0.2, 1.36],
  [0.35, 1.27],
  [0.85, 1.12],
  [1.4, 0.95],
  [1.9, 0.68],
  [2.35, 0.34],
])
/** The upper edge of the closed pages along the front. It moves like a wave. */
const pages = profile([
  [-2.2, 0.1],
  [-1.75, 0.22],
  [-1.3, 0.47],
  [-0.85, 0.5],
  [-0.4, 0.34],
  [0.1, 0.36],
  [0.6, 0.5],
  [0.95, 0.6],
  [1.35, 0.5],
  [1.9, 0.3],
  [2.35, 0.14],
])

const soft = (t: number): number => {
  const s = Math.max(0, Math.min(1, t))
  return s * s * (3 - 2 * s)
}

/** Where the slanted page begins behind, and where the closed pages begin in front. */
const PAGE = { from: 0.06, to: 0.84 } as const

/** Each half of the verse lies on the page as a band: from where to where, and how far down the slope. */
const BANDS = [
  { left: -1.28, right: 1.55, top: 0.07, bottom: 0.4 },
  { left: -1.72, right: 0.72, top: 0.47, bottom: 0.79 },
] as const
const RAISED = 0.05

/**
 * The open book under المتنبي, with his verse in raised letters: أنا الذي نظر الأعمى إلى أدبي / وأسمعت كلماتي من به صمم.
 * Made by looking at photos of the work of سعد الربيعي, see docs/research/landmark-models.md.
 */
export function mutanabbiBook(cell: number, box: Box = WHOLE): Clay {
  const ink = BANDS.map((_, line) => reliefOf(line))
  const quill = bar(
    curve([
      [-1.98, 0.5, 0],
      [-1.86, 0.72, 0],
      [-1.66, 0.94, 0],
      [-1.38, 1.1, 0],
    ]).map((p, i) => [p[0], p[1], 0, 0.02 + 0.045 * Math.sin((i / 30) * Math.PI) ** 2] as const),
  )
  const written = (x: number, down: number): number => {
    let most = 0
    BANDS.forEach(({ left, right, top, bottom }, i) => {
      const [u, v] = [(x - left) / (right - left), (down - top) / (bottom - top)]
      if (u > -0.02 && u < 1.02 && v > -0.05 && v < 1.05) most = Math.max(most, ink[i]?.(u, v) ?? 0)
    })
    return most
  }
  const surface = (x: number, z: number): number => {
    const [high, low] = [ridge(x), Math.min(ridge(x) - 0.04, pages(x))]
    if (z <= PAGE.from) return high - 0.5 * Math.max(0, -z - 0.5) ** 1.5
    const down = (z - PAGE.from) / (PAGE.to - PAGE.from)
    const slope = high + (low - high) * (0.35 * soft(down) + 0.65 * Math.min(1, down))
    const belly = 0.05 * Math.sin(Math.min(1, down) * Math.PI) * Math.sin(x * 2.1 + 0.4)
    const feather = quill(x, slope, 0)
    const barbs = feather < 0 ? 0.018 + 0.006 * Math.cos((x * 0.5 + slope) * 130) : 0
    return slope + belly + Math.max(RAISED * written(x, down), down < 1 ? barbs : 0)
  }
  const body: Region = (x, y, z) => {
    const top = surface(x, z)
    const share = y / Math.max(0.1, pages(x))
    // Hundreds of sheets, drawn as a few deep lines that follow the wave.
    const sheets =
      0.011 * Math.cos(share * 34 + Math.sin(x * 3) * 0.5) +
      0.008 * Math.cos(share * 57 + Math.sin(x * 5 + 1) * 0.9)
    const rough =
      0.022 * Math.sin(y * 7 + 2.3 * Math.sin(z * 5)) * Math.cos(z * 4.3 + y) +
      0.013 * Math.sin(y * 19 - 1.9 * Math.sin(z * 11 + 1) + x * 3) +
      0.006 * Math.cos(y * 47 + z * 31 + 2 * Math.sin(x * 9 + y * 13))
    const front = z - BOOK.front + 0.1 * share - (share < 1 ? sheets : 0)
    const right = (x - BOOK.right + 0.3 * y - (share < 1 ? sheets : 0)) * 0.95
    return Math.max(
      // The page is slanted, so the height above it is more than the distance to it.
      (y - top) * 0.72,
      front * 0.95,
      right,
      BOOK.left - x + 0.14 * y + rough,
      BOOK.back - z + 0.16 * y + rough,
      -y,
    )
  }
  const clay = new Clay(...box, cell)
  clay.work((_, x, y, z) => body(x, y, z))
  return clay.settle()
}
