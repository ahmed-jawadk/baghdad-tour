import type { Outline } from '../../kit/outlines.ts'

/**
 * The word الزوراء as it stands on both towers: one knot of tall strokes in an oval. Drawn after the photo of 2014
 * (docs/research/landmark-models.md). Places are hundredths of the oval with its ring, from its upper left corner.
 */
type Point = readonly [x: number, y: number]

/** Strokes of a broad pen, as 'x y width' from the first touch to the last. */
const STROKES = [
  // The tall stroke on the left runs down over the knot and closes a loop on the right.
  '38.5 8.5 1.5, 37.6 14 4, 37 21 4, 37.3 28 4, 39.5 33 4.6, 44 37.8 4.8, 50 41 4.6, 57 44.3 4.6, 64 48 4.4, 70.5 52.5 4, 74.6 58 3.4, 76 65 3.2, 75.4 71 3.6, 72 74.6 4, 68.4 74.2 3.4, 65.6 71 2',
  '39 9 2, 40.6 14 4.6, 42.8 20 3.6, 44.8 26 3, 46.6 32 2.8, 49 37.5 2',
  '43.6 7.6 1.2, 46.6 11.5 4.6, 49 17 5, 49.8 24 4, 50 31 3.8, 50.4 36.4 3.4',
  // The large bow around the right side.
  '51 32 2.4, 55 33.6 4.8, 61 36.6 5, 68 41 5, 74.5 46.8 4.8, 79 54 4.6, 81 62 4.4, 80.6 70 4.2, 78 78 4, 73.4 85.4 3.6, 67 91.5 3, 60 95.6 2.2, 53.4 97 .8',
  // Two uprights in the middle.
  '46 43.6 .8, 44.6 47.5 3.6, 43.4 53 5.6, 43 59 6.4, 43 64 6.4',
  '48.8 44.4 .8, 50 48 3.4, 50.8 53 4.4, 51.2 59 5, 51.4 63 5',
  '53 59.5 5, 57 55.6 5.4, 61 53.2 4.4, 66 54 2.8, 72.6 53.6 1',
  // The feet below the knot.
  '43.6 72 6, 43.4 77 5, 41 81.4 3.4, 38 83.6 2.2, 34.4 84.6 .6',
  '50.4 73 3.4, 50.3 78 3.2, 49.8 82.6 2.4, 51.4 84.4 .8',
  '59 72 4.6, 58.8 77 4.4, 56.6 81.4 3.8, 52.6 85 3.4, 48.4 86.8 3, 44.4 86.4 2.6, 41 83.8 .8',
  '57 56.4 1, 62 57.4 3.4, 65.4 61.6 4, 66 67 4, 65.4 73 3.8, 63 79.6 3.6, 58.8 85 3.4, 53.4 88.4 3.2, 48 89 1.6',
  '50.8 87 3.6, 50.8 92 3.8, 49.4 95.6 3, 44.6 97.4 .6',
] as const

/** Broad parts, as an outline and the hole in it. */
const BODIES = [
  [
    '48.6 12, 52 14.4, 54 16.4, 57.4 17, 60.4 19, 62.6 21.6, 61.4 25, 57 24, 53 24.6, 50.6 27, 48.6 20',
  ],
  [
    '38.2 34.4, 35 36.4, 30 39.4, 26 43.6, 24.4 48.4, 25.6 53.4, 29 57.4, 27.8 61, 26.6 65.4, 29.4 61.6, 33.6 59, 37 57.4, 37.8 53, 39.6 48, 42 43.8, 44.4 41.6, 41.4 38.4',
    '30.6 46.8, 33.4 45.5, 36.6 45.5, 39.2 46.4, 37.4 50.6, 35 52.4, 32.2 51',
  ],
  [
    '30.4 61.8, 36 60.6, 41 60.6, 48 60.4, 53 58, 57.6 58.4, 59.6 62, 60.8 67, 61 74, 56 74.2, 48 74.2, 41 74.2, 38.6 71.4, 33 70.2, 28.8 71.4, 28.8 66',
    '49.4 66.8, 51.6 65.1, 54.6 65.4, 55.2 67.4, 53 68.8, 50.6 68.5',
  ],
] as const

const numbersOf = (text: string): number[][] =>
  text.split(',').map((place) => place.trim().split(' ').map(Number))

/** Points on a smooth curve (Catmull-Rom) through all places, four for every step. */
function curve(places: readonly number[][], closed: boolean): number[][] {
  const count = places.length
  const near = (i: number): number[] =>
    places[closed ? (i + count) % count : Math.min(Math.max(i, 0), count - 1)] ?? []
  const steps = Array.from({ length: (closed ? count : count - 1) * 4 }, (_, k) => k / 4)
  const points = steps.map((t) => {
    const [i, u] = [Math.floor(t), t % 1]
    const [a, b, c, d] = [near(i - 1), near(i), near(i + 1), near(i + 2)]
    return b.map((from, k) => {
      const [p, q, r] = [a[k] ?? 0, c[k] ?? 0, d[k] ?? 0]
      const bend = 2 * p - 5 * from + 4 * q - r + (3 * from - p - 3 * q + r) * u
      return from + (u * (q - p + u * bend)) / 2
    })
  })
  return closed ? points : [...points, near(count - 1)]
}

/** The edges of a stroke, `wide` and `high` being the size of the oval, so that the pen is equally broad everywhere. */
function strokeOf(text: string, place: (point: Point) => Point, wide: number): number[] {
  const way = curve(numbersOf(text), false).map(([x = 0, y = 0, pen = 0]) => ({
    at: place([x, y]),
    pen: (pen / 200) * wide,
  }))
  const sides = way.map(({ at, pen }, i) => {
    const [before, after] = [way[i - 1]?.at ?? at, way[i + 1]?.at ?? at]
    const [dx, dy] = [after[0] - before[0], after[1] - before[1]]
    const long = Math.hypot(dx, dy) || 1
    const [ox, oy] = [(-dy / long) * pen, (dx / long) * pen]
    return { left: [at[0] + ox, at[1] + oy], right: [at[0] - ox, at[1] - oy] }
  })
  return [...sides.map(({ right }) => right), ...sides.map(({ left }) => left).reverse()].flat()
}

/** How much of the oval the word fills: a little less than in the photo, because our ring is broader. */
const FILL = 0.95

/** All parts of the word around `along` and `up`, each with its holes. `wide` and `high` are metres of the whole oval. */
export function nameOutlines(along: number, up: number, wide: number, high: number): Outline[][] {
  const place = ([x, y]: Point): Point => [
    along + (x / 100 - 0.5) * wide * FILL,
    up + (0.5 - y / 100) * high * FILL,
  ]
  return [
    ...STROKES.map((text) => [strokeOf(text, place, wide * FILL)]),
    ...BODIES.map((outlines) =>
      outlines.map((text) =>
        curve(numbersOf(text), true).flatMap(([x = 0, y = 0]) => place([x, y])),
      ),
    ),
  ]
}
