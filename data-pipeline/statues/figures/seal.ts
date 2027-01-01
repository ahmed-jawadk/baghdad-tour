import { Clay, type Box } from '../clay.ts'

/** The cylinder seal of إنقاذ الثقافة, without the man. It uses no human body. */
export const SEAL_BODY = {} as const

/** The same seal as in the game: the piece that falls, and its foot. Metres above the steps. */
export const SEAL = {
  ...{ radius: 0.78, long: 4.56, lean: 0.3, right: 0.09, up: 1.33 },
  foot: { radius: 0.79, high: 1.05 },
} as const

/** Three corners of one cut: two at its wide head, and then its tip. */
type Wedge = readonly [x: number, y: number, x: number, y: number, x: number, y: number]

/**
 * The cuts that a viewer sees, read from the photo of طيف and turned upright. Both numbers go from 0 to 10: across
 * the whole photo piece, and from the top down.
 */
const FRONT: readonly Wedge[] = [
  ...([
    [2.05, 0.55, 2.4, 0.7, 1.55, 1.15],
    [1.12, 1.27, 1.35, 1.12, 2.4, 1.65],
    [2.4, 0.77, 2.45, 0.97, 3.4, 0.92],
    [2.4, 1.03, 2.4, 1.22, 3.55, 1.17],
    [2.35, 1.28, 2.35, 1.46, 3.3, 1.4],
    [4.0, 1.13, 4.5, 1.27, 2.75, 1.7],
  ] as const),
  ...([
    [6.4, 0.9, 6.4, 1.12, 8.2, 0.97],
    [6.15, 1.32, 6.15, 1.65, 9.0, 1.5],
    [7.0, 1.28, 7.4, 1.28, 7.15, 1.88],
    [7.8, 1.27, 8.1, 1.27, 7.95, 1.88],
    [8.6, 1.23, 8.85, 1.23, 8.72, 1.85],
    [7.5, 2.05, 7.8, 1.9, 8.3, 2.38],
  ] as const),
  ...([
    [0.75, 2.92, 1.1, 2.92, 0.92, 3.55],
    [0.55, 3.08, 0.55, 3.35, 1.95, 3.2],
    [2.4, 2.87, 3.2, 2.87, 2.9, 3.6],
    [1.45, 3.6, 1.8, 3.35, 2.75, 3.85],
    [0.75, 4.02, 1.15, 4.02, 1.05, 4.6],
    [1.35, 4.22, 1.75, 4.22, 1.65, 4.7],
    [1.75, 4.2, 2.15, 4.0, 3.15, 4.6],
    [1.55, 4.67, 1.55, 4.95, 2.8, 4.87],
    [3.05, 4.83, 3.4, 4.57, 5.05, 4.98],
    [3.8, 4.6, 3.5, 4.27, 5.3, 4.05],
    [5.3, 4.05, 6.05, 4.05, 5.75, 4.8],
  ] as const),
  ...([
    [5.25, 2.98, 5.6, 2.8, 6.3, 3.2],
    [5.2, 3.27, 5.55, 3.1, 6.2, 3.5],
    [4.9, 3.63, 5.3, 3.45, 5.9, 3.82],
    [6.5, 2.98, 6.95, 2.8, 7.75, 3.25],
    [6.4, 3.4, 6.8, 3.13, 7.65, 3.57],
    [6.35, 3.72, 6.7, 3.5, 7.6, 3.83],
  ] as const),
  ...([
    [0.6, 6.45, 0.95, 6.45, 0.8, 7.15],
    [2.3, 6.5, 2.35, 6.77, 4.1, 6.65],
    [2.85, 6.78, 2.9, 6.95, 4.05, 6.9],
    [2.55, 6.97, 2.6, 7.15, 4.8, 7.15],
    [2.15, 7.2, 2.2, 7.45, 4.4, 7.4],
    [4.1, 6.45, 4.8, 6.45, 4.4, 7.05],
    [5.95, 6.5, 7.0, 6.5, 6.5, 7.6],
    [7.25, 6.97, 7.95, 6.97, 7.7, 7.5],
  ] as const),
  ...([
    [1.5, 7.75, 1.5, 8.05, 3.4, 7.93],
    [3.6, 7.63, 3.6, 7.88, 6.2, 7.72],
    [6.8, 7.65, 7.5, 7.65, 7.05, 8.65],
    [3.45, 8.03, 4.2, 8.03, 3.75, 8.48],
    [4.45, 8.05, 5.2, 8.05, 4.9, 8.45],
    [5.3, 8.07, 6.0, 8.07, 5.65, 8.45],
    [6.1, 8.07, 6.75, 8.07, 6.4, 8.45],
    [1.3, 8.2, 1.3, 8.55, 3.1, 8.38],
    [2.0, 8.08, 2.65, 8.08, 2.35, 8.68],
    [3.95, 8.45, 3.95, 8.72, 6.2, 8.58],
  ] as const),
  ...([
    [1.2, 8.95, 2.0, 8.95, 1.75, 9.65],
    [2.25, 8.88, 3.05, 8.88, 2.75, 9.92],
    [1.15, 9.57, 1.2, 9.85, 3.35, 9.77],
    [3.85, 9.15, 3.9, 9.43, 5.7, 9.32],
    [4.6, 9.0, 5.3, 9.0, 5.1, 9.92],
    [6.0, 9.27, 6.0, 9.52, 7.3, 9.43],
    [5.5, 9.62, 5.5, 9.85, 7.3, 9.7],
    [7.45, 8.92, 8.0, 8.92, 7.7, 9.6],
  ] as const),
]

/** The cuts behind the man, read from the photo of Amjedha95, in points of that photo. */
const BEHIND: readonly Wedge[] = [
  ...([
    [608, 630, 625, 655, 555, 695],
    [628, 655, 628, 690, 695, 692],
    [628, 695, 628, 730, 698, 732],
    [628, 745, 632, 770, 690, 768],
    [715, 732, 720, 770, 660, 780],
    [535, 735, 548, 710, 602, 762],
  ] as const),
  ...([
    [517, 820, 520, 860, 612, 855],
    [528, 880, 528, 912, 632, 905],
    [635, 812, 667, 815, 645, 920],
    [580, 872, 612, 872, 597, 960],
    [686, 818, 690, 845, 755, 875],
    [690, 872, 712, 880, 700, 905],
    [722, 885, 740, 893, 732, 922],
    [655, 925, 655, 958, 752, 972],
  ] as const),
  ...([
    [530, 987, 530, 1015, 615, 1010],
    [575, 1022, 575, 1045, 642, 1045],
    [578, 1052, 578, 1078, 625, 1068],
    [575, 1085, 575, 1105, 648, 1110],
    [648, 1040, 682, 1045, 660, 1118],
    [698, 1105, 703, 1068, 742, 1117],
  ] as const),
  ...([
    [507, 1185, 508, 1225, 590, 1218],
    [510, 1252, 512, 1287, 585, 1283],
    [622, 1187, 622, 1220, 705, 1217],
    [620, 1242, 622, 1275, 702, 1272],
    [620, 1305, 622, 1342, 705, 1330],
  ] as const),
  ...([
    [490, 1425, 497, 1480, 577, 1467],
    [578, 1488, 603, 1442, 660, 1530],
    [670, 1415, 705, 1418, 690, 1530],
    [713, 1468, 713, 1500, 753, 1497],
  ] as const),
  ...([
    [503, 1640, 522, 1600, 578, 1670],
    [628, 1645, 652, 1590, 685, 1672],
    [700, 1640, 718, 1598, 745, 1665],
    [505, 1700, 515, 1660, 578, 1718],
    [625, 1720, 637, 1678, 680, 1730],
  ] as const),
]

/** A cut on the unrolled surface: the angle around the seal from the viewer, and metres from its lower end. */
type Cut = readonly (readonly [angle: number, along: number])[]

const points = (wedge: Wedge): [number, number][] =>
  [0, 2, 4].map((i) => [wedge[i] ?? 0, wedge[i + 1] ?? 0])
const around = (share: number): number => Math.asin(Math.max(-0.98, Math.min(0.98, share)))

const front = (wedge: Wedge): Cut =>
  points(wedge).map(([x, y]) => [around((x - 4.9) / 4.65), ((10 - y) * SEAL.long) / 10])
/** That camera stood behind the man, 135 degrees around the seal, and lower parts were closer to it. */
const behind = (wedge: Wedge): Cut =>
  points(wedge).map(([x, y]) => {
    const wide = 224 + (y - 290) * 0.03
    return [(135 * Math.PI) / 180 + around((x - 543) / wide), 4.45 - (y - 290) / 330]
  })
/** No photo shows the last quarter, so the signs from behind are repeated there. */
const unseen = (wedge: Wedge): Cut =>
  behind(wedge).map(([angle, along]) => [angle + (102 * Math.PI) / 180, along])

/** The cuts on the foot that stands, from the same front photo. */
const FOOT: readonly Cut[] = (
  [
    [2.48, 1.95, 2.95, 1.3, 3.5, 2.4],
    [2.48, 2.95, 2.55, 2.35, 3.4, 2.92],
    [2.3, 3.15, 2.32, 3.85, 3.25, 3.35],
    [2.7, 4.05, 2.7, 4.75, 3.55, 4.15],
    [1.02, 2.75, 1.02, 3.55, 1.9, 3.2],
    [1.45, 4.3, 1.75, 3.65, 2.35, 4.55],
    [4.9, 1.55, 5.3, 2.1, 4.3, 2.75],
    [3.65, 5.7, 3.65, 6.4, 4.95, 6.1],
    [1.02, 7.0, 1.4, 6.85, 1.8, 7.9],
    [8.6, 2.65, 8.85, 2.65, 8.73, 3.9],
    [8.67, 5.2, 8.75, 4.55, 9.1, 5.45],
    [8.75, 6.5, 8.9, 6.0, 9.2, 6.85],
    [8.68, 7.35, 8.85, 6.95, 9.2, 7.85],
  ] as const
).map((wedge) => points(wedge).map(([x, y]) => [around((x - 4.95) / 4.7), ((10 - y) * 1.05) / 10]))

/** Only the cuts whose middle lies between two angles. Near its edges a photo can't be read exactly. */
const between = (cuts: readonly Cut[], from: number, to: number): Cut[] =>
  cuts.filter((cut) => {
    const middle = (cut.reduce((sum, [angle]) => sum + angle, 0) / cut.length) * (180 / Math.PI)
    return middle > from && middle < to
  })

/** How far a point is from a triangle on the surface, negative inside, and how close it is to the head of the cut. */
function inside(
  cut: Cut,
  angle: number,
  along: number,
  radius: number,
): [away: number, deep: number] {
  const flat = cut.map(([a, s]) => {
    const turn = Math.atan2(Math.sin(a - angle), Math.cos(a - angle))
    return [turn * radius, s - along] as const
  })
  const [a, b, c] = flat
  if (!a || !b || !c) return [9, 0]
  const turn = Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) || 1
  let away = -Infinity
  for (const [p, q] of [
    [a, b],
    [b, c],
    [c, a],
  ] as const) {
    const [dx, dy] = [q[0] - p[0], q[1] - p[1]]
    const long = Math.hypot(dx, dy) || 1e-9
    away = Math.max(away, (turn * (p[1] * dx - p[0] * dy)) / long)
  }
  const head = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] as const
  const long = Math.hypot(c[0] - head[0], c[1] - head[1]) || 1
  return [away, Math.max(0, 1 - Math.hypot(head[0], head[1]) / long)]
}

const DEEP = 0.075

/** The seal is built of blocks. Metres from its lower end where they meet. */
const JOINTS = [0.45, 1.27, 2.03, 2.45, 3.3, 3.72, 4.13] as const

const WHOLE: Box = [
  [-1, -0.06, -0.9],
  [2.3, 6.05, 0.9],
]

/** The seal leans to the right, where the man stands. Metres above the steps. */
export function seal(cell: number, box: Box = WHOLE): Clay {
  const clay = new Clay(...box, cell)
  const [c, s] = [Math.cos(SEAL.lean), Math.sin(SEAL.lean)]
  const falling = [
    ...between(FRONT.map(front), -90, 88),
    ...between(BEHIND.map(behind), 104, 190),
    ...between(BEHIND.map(unseen), 208, 258),
  ]
  const carve = (cuts: readonly Cut[], angle: number, along: number, radius: number): number => {
    let depth = 0
    for (const cut of cuts) {
      const [first] = cut
      if (!first || Math.abs(first[1] - along) > 0.9) continue
      const [away, head] = inside(cut, angle, along, radius)
      if (away > cell * 0.5) continue
      depth = Math.max(
        depth,
        Math.min(1, (cell * 0.5 - away) / (cell * 1.1)) * DEEP * (0.5 + 0.5 * head),
      )
    }
    return depth
  }
  return clay.work((_, x, y, z) => {
    const [px, py] = [x - SEAL.right, y - SEAL.up]
    const [aside, along] = [px * c - py * s, px * s + py * c]
    const near = Math.hypot(aside, z) - SEAL.radius
    let upper = Math.max(near, -along, along - SEAL.long)
    if (Math.abs(near) < 0.12 && along > -0.05 && along < SEAL.long + 0.05) {
      const joint = Math.min(...JOINTS.map((place) => Math.abs(along - place)))
      const groove = Math.max(0, 1 - joint / (cell * 1.3)) * cell * 0.45
      upper = Math.max(
        upper,
        near + carve(falling, Math.atan2(aside, z), along, SEAL.radius) + groove,
      )
    }
    const round = Math.hypot(x, z) - SEAL.foot.radius
    let foot = Math.max(round, y - SEAL.foot.high, -0.05 - y)
    if (Math.abs(round) < 0.12)
      foot = Math.max(foot, round + carve(FOOT, Math.atan2(x, z), y, SEAL.foot.radius))
    // The dark core that is left between both pieces.
    const core = Math.max(Math.hypot(x - SEAL.right * (y - 1), z) - 0.3, Math.abs(y - 1.15) - 0.35)
    return Math.min(upper, foot, core)
  })
}
