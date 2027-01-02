import { Clay, type Box } from '../clay.ts'
import { hull, limb, sheet, weld, type Solid } from '../solids.ts'
import { add, mix, scale, sub, unit, type Vec } from '../vector.ts'

/** نصب النسور by ميران السعدي, without its plinth. It uses no human body. */
export const EAGLES_BODY = {} as const

const RAD = Math.PI / 180

/**
 * The monument is one ball, cut in two by a leaning plane. Both halves slid along the cut, one up and one down, and each
 * carries a face with a mask. Metres. All of it was measured in four photos, see docs/research/landmark-models.md: in
 * the one from the side, a cut that leans by 17 degrees explains both distances between the halves.
 */
const BALL = { radius: 1.45, lean: 17, slide: 0.67 } as const
const [LEAN_S, LEAN_C] = [Math.sin(BALL.lean * RAD), Math.cos(BALL.lean * RAD)]
/** Up along the cut, and out of the cut on the side of the lower face. */
const UP: Vec = [0, LEAN_C, LEAN_S]
const OUT: Vec = [0, -LEAN_S, LEAN_C]
const LOWEST = 0.06
const LOWER: Vec = [0, LOWEST + BALL.radius, -0.1]
const UPPER: Vec = add(LOWER, scale(UP, BALL.slide))
/** Top of the upper half, where the eagles stand. */
const PERCH = UPPER[1] + BALL.radius

/** Places on the mask in degrees: to the side of its nose, and above the middle of the face. */
type Spot = readonly [aside: number, up: number]

/** How far a place is from an outline, in degrees and negative inside. */
function toOutline(ring: readonly Spot[], x: number, y: number): number {
  let [best, inside] = [Infinity, false]
  ring.forEach(([ax, ay], i) => {
    const [bx, by] = ring[(i + 1) % ring.length] ?? [ax, ay]
    const [dx, dy] = [bx - ax, by - ay]
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)))
    best = Math.min(best, Math.hypot(ax + dx * t - x, ay + dy * t - y))
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside
  })
  return inside ? -best : best
}

/** A curve from one corner to another, bent by `rise` degrees in its middle. */
const bow = ([ax, ay]: Spot, [bx, by]: Spot, rise: number): Spot[] => {
  const long = Math.hypot(bx - ax, by - ay) || 1
  const [nx, ny] = [(ay - by) / long, (bx - ax) / long]
  return Array.from({ length: 10 }, (_, i): Spot => {
    const t = i / 10
    const out = 4 * t * (1 - t) * rise
    return [ax + (bx - ax) * t + nx * out, ay + (by - ay) * t + ny * out]
  })
}

interface Panel {
  readonly ring: readonly Spot[]
  /** Metres that it stands out of the ball, or lies in it. */
  readonly out: number
  /** A hollow that gets shallower downwards: where it begins and ends, and how far out it ends. */
  readonly fades?: readonly [from: number, to: number, out: number]
  /** Degrees between two welded plates, and the direction that they run in. */
  readonly seam: number
  readonly turn: number
}

const EYE_IN = 2
const eye = (side: 1 | -1): Spot[] => {
  const [inner, outer]: [Spot, Spot] = [
    [side * EYE_IN, 3],
    [side * 33, 13],
  ]
  return side > 0
    ? [...bow(inner, outer, 9), ...bow(outer, inner, -1)]
    : [...bow(outer, inner, 9), ...bow(inner, outer, -1)]
}
const MOUTH: readonly [left: Spot, right: Spot] = [
  [-45, -20],
  [12, -17],
]

/** The mask from the forehead down. Later ones lie on top of earlier ones. */
const PANELS: readonly Panel[] = [
  // The forehead is two plates that meet in a ridge above the nose.
  {
    ring: [
      [-60, 20],
      [-34, 14],
      [0, 3],
      [0, 90],
      [-60, 90],
    ],
    out: 0.03,
    seam: 9,
    turn: 90,
  },
  {
    ring: [
      [0, 3],
      [34, 14],
      [64, 22],
      [64, 90],
      [0, 90],
    ],
    out: 0.07,
    seam: 9,
    turn: 90,
  },
  {
    ring: [
      [-64, 23],
      [-34, 14],
      [-45, -20],
      [-66, -16],
    ],
    out: 0.035,
    seam: 9,
    turn: 90,
  },
  // The cloth across the nose, from one cheek to the other.
  {
    ring: [
      [-34, 14],
      [-2, 3],
      [2, 3],
      [34, 14],
      [66, 10],
      [66, -14],
      [30, -22],
      ...bow(MOUTH[1], MOUTH[0], -7),
    ],
    ...{ out: 0.07, seam: 6, turn: 8 },
  },
  { ring: eye(-1), out: -0.13, seam: 6, turn: 0 },
  { ring: eye(1), out: -0.13, seam: 6, turn: 0 },
  {
    ring: [...bow(MOUTH[0], MOUTH[1], 7), ...bow(MOUTH[1], MOUTH[0], 10)],
    ...{ out: -0.07, fades: [-12, -29, 0.028], seam: 8, turn: 55 },
  },
  // The chin is wrapped twice, and the second cloth opens on one side.
  {
    ring: [
      [-45, -20],
      [-38, -60],
      [-20, -90],
      [-90, -90],
      [-66, -16],
    ],
    out: 0.03,
    seam: 10,
    turn: 90,
  },
  {
    ring: [...bow([13, -18], [60, -62], 9), ...bow([60, -62], [13, -18], 1)],
    out: -0.13,
    seam: 7,
    turn: 60,
  },
]

/** Degrees from the cut: a smooth raised rim runs around each half. */
const RIM = { wide: 25, out: 0.05, seam: 8 } as const
/** A welded seam: how wide and how deep it is, in metres. */
const SEAM = { half: 0.011, deep: 0.011 } as const
const METRES = BALL.radius * RAD

/** 1 in the middle of a seam and 0 beside it. `away` is in metres. */
const seamAt = (away: number): number => Math.max(0, 1 - Math.abs(away) / (SEAM.half * 1.6))
/** Metres to the next of many lines that are `every` degrees apart. */
const toNext = (degrees: number, every: number, perDegree = METRES): number =>
  (Math.abs(((degrees / every) % 1) + (degrees < 0 ? 1 : 0) - 0.5) - 0.5) * every * perDegree

/** How far the mask stands out of the ball at a place on the face. */
function mask(aside: number, up: number, fromCut: number, around: number): number {
  const edge = 0.5
  let out = 0
  let seam = seamAt(toNext(up, 10))
  for (const panel of PANELS) {
    const inside = Math.min(1, Math.max(0, 0.5 - toOutline(panel.ring, aside, up) / edge))
    if (inside <= 0) continue
    const [c, s] = [Math.cos(panel.turn * RAD), Math.sin(panel.turn * RAD)]
    const [from, to, end] = panel.fades ?? [0, 1, panel.out]
    const faded = Math.min(1, Math.max(0, (up - from) / (to - from)))
    out += (panel.out + (end - panel.out) * faded - out) * inside
    seam = seamAt(toNext(aside * c + up * s, panel.seam)) * inside + seam * (1 - inside)
  }
  const rim = Math.min(1, Math.max(0, 0.5 - (fromCut - RIM.wide) / edge))
  out += (RIM.out - out) * rim
  seam = seamAt(toNext(around, RIM.seam)) * rim + seam * (1 - rim)
  return out - seam * SEAM.deep
}

/** One half of the ball. The upper one looks the other way. */
function halfBall(middle: Vec, side: 1 | -1, tilt: number): Solid {
  const reach = BALL.radius + 0.12
  return {
    low: sub(middle, [reach, reach, reach]),
    high: add(middle, [reach, reach, reach]),
    away: ([px, py, pz]) => {
      const [x, y, z] = [px - middle[0], py - middle[1], pz - middle[2]]
      const from = Math.sqrt(x * x + y * y + z * z) || 1e-6
      const out = (y * OUT[1] + z * OUT[2]) * side
      const ball = from - BALL.radius
      // Around the axis of the cut, for the rays on the flat side and on the rim.
      const around = Math.atan2(x, y * UP[1] + z * UP[2]) / RAD
      const flat = Math.hypot(x, y * UP[1] + z * UP[2])
      const ray = flat > 0.7 ? seamAt(toNext(around, RIM.seam, flat * RAD)) * SEAM.deep : 0
      if (Math.abs(ball) > 0.3 || out < -0.1) return Math.max(ball, -out)
      const aside = Math.atan2(x * side, z * side) / RAD
      const up = Math.asin(Math.max(-1, Math.min(1, y / from))) / RAD + tilt
      const fromCut = Math.asin(Math.max(-1, Math.min(1, out / from))) / RAD
      return Math.max(ball - mask(aside, up, fromCut, around), ray - out)
    },
  }
}

/** Above the ball: metres from the middle of the perch. */
const perched = ([x, y, z]: Vec): Vec => [x, y + PERCH, z + UPPER[2] - 0.06]

/** An eagle that looks out of the group: a neck, a round head and a beak with a hook. */
function eagle(neck: readonly (readonly [Vec, number])[], look: Vec, head: number): Solid[] {
  const places = neck.map(([place, thick]) => [perched(place), thick] as const)
  const [end] = places.at(-1) ?? [perched([0, 0, 0])]
  const way = unit(look)
  const at = (along: number, down: number): Vec =>
    add(end, [way[0] * along * head, (way[1] * along - down) * head, way[2] * along * head])
  return [
    ...places.slice(1).map(([place, thick], i) => {
      const [before, was] = places[i] ?? [place, thick]
      return limb(before, was, place, thick)
    }),
    limb(end, head, at(0.7, 0.05), head * 0.72),
    limb(at(0.7, 0.05), head * 0.7, at(1.7, 0.22), head * 0.3),
    limb(at(1.7, 0.22), head * 0.3, at(1.9, 0.6), head * 0.1),
  ]
}

/** Two sheets that meet in a fold, as a wing that is half closed. */
const wing = (tip: Vec, fold: readonly [Vec, Vec], end: Vec): Solid[] =>
  [tip, end].map((corner) => sheet([corner, ...fold].map(perched), 0.06))

/** A long feather with a round end and a sharp ridge along its middle. */
const feather = (foot: Vec, top: Vec, thick: number): Solid[] => [
  limb(perched(foot), thick * 1.1, perched(top), thick),
  sheet(
    [foot, top, add(top, [0, -thick, thick * 1.5]), add(foot, [0, 0, thick * 1.5])].map(perched),
    0.03,
  ),
]

const box = ([x, y, z]: Vec, [wide, high, deep]: Vec): Vec[] =>
  [-1, 1].flatMap((i) =>
    [0, 1].flatMap((j) =>
      [-1, 1].map((k): Vec => [x + (i * wide) / 2, y + j * high, z + (k * deep) / 2]),
    ),
  )

const GROUP: readonly Solid[] = [
  hull(box([0, -0.12, 0], [0.86, 0.22, 0.8]).map(perched)),
  // The body of the group grows wider upwards, like a vase with flat sides.
  hull(
    [...box([0.02, 0.08, 0], [0.56, 0.01, 0.5]), ...box([0.06, 1.1, 0.02], [0.94, 0.01, 0.84])].map(
      perched,
    ),
  ),
  hull(
    [...box([0.06, 1.09, 0.02], [0.94, 0.01, 0.84]), ...box([0.1, 1.62, 0], [0.44, 0.01, 0.4])].map(
      perched,
    ),
  ),
  ...wing(
    [-0.52, 2.22, -0.24],
    [
      [-0.34, 1, 0.42],
      [0.06, 1.66, 0.04],
    ],
    [0.1, 2, 0.84],
  ),
  ...wing(
    [-0.52, 2.22, -0.24],
    [
      [-0.3, 1, -0.38],
      [0.06, 1.66, 0.04],
    ],
    [0.22, 2.16, -0.22],
  ),
  ...wing(
    [0.22, 2.16, -0.22],
    [
      [0.46, 1, -0.3],
      [0.06, 1.66, 0.04],
    ],
    [0.34, 1.98, 0.3],
  ),
  ...eagle(
    [
      [[-0.15, 1.1, 0.2], 0.24],
      [[-0.38, 1.36, 0.36], 0.19],
    ],
    [-0.75, -0.25, 0.6],
    0.2,
  ),
  ...eagle(
    [
      [[-0.1, 1.05, -0.1], 0.24],
      [[-0.46, 1.16, -0.2], 0.17],
    ],
    [-0.9, -0.3, -0.4],
    0.18,
  ),
  ...eagle(
    [
      [[0.1, 1.05, 0.05], 0.3],
      [[0.5, 1.28, 0.04], 0.2],
      [[0.7, 1.52, 0], 0.13],
    ],
    [1, 0.04, -0.05],
    0.14,
  ),
  ...eagle(
    [
      [[-0.2, 0.1, 0.05], 0.14],
      [[-0.42, 0.58, 0.1], 0.18],
      [[-0.54, 0.84, 0.1], 0.17],
    ],
    [-0.85, -0.55, 0.05],
    0.17,
  ),
  ...eagle(
    [
      [[0.16, 0.1, -0.16], 0.16],
      [[0.34, 0.6, -0.4], 0.18],
      [[0.38, 0.84, -0.48], 0.17],
    ],
    [0.45, -0.25, -0.85],
    0.18,
  ),
  ...eagle(
    [
      [[0.2, 0.7, 0.2], 0.22],
      [[0.28, 0.98, 0.42], 0.17],
    ],
    [0.35, 0.0, 0.95],
    0.17,
  ),
  ...feather([-0.12, 0.06, 0.2], [-0.2, 0.76, 0.42], 0.13),
  ...feather([0.06, 0.06, 0.2], [0.02, 0.6, 0.44], 0.13),
]

const WHOLE: Box = [
  [-1.62, -0.2, -1.75],
  [1.62, PERCH + 2.3, 1.75],
]

/** Metres above the cone that carries the ball. The viewer stands in front of the lower face. */
export function eagles(cell: number, whole: Box = WHOLE): Clay {
  const clay = new Clay(...whole, cell)
  // Both photos of the faces show the eyes a little above the middle, although the cut leans.
  weld(clay, halfBall(LOWER, 1, 9))
  weld(clay, halfBall(UPPER, -1, 0))
  weld(clay, hull(box([0, -0.15, mix(LOWER, UPPER, 0.2)[2]], [0.95, 0.4, 0.8])))
  for (const part of GROUP) weld(clay, part)
  return clay
}
