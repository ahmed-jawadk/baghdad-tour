import type { Local, Shaper } from '../../kit/shaper.ts'
import { polished, smooth, type Stuff } from '../../kit/stuff.ts'
import { outlineAt, rising, UP, type Side } from './plan.ts'

const WHITE = smooth('#d9cfbb')
/** The inner half of a blade, where the next one keeps the light away. */
const CREASE = smooth('#bdb29c')
const EDGE = smooth('#e6dcc9')
const SHADE = smooth('#b9ae9a')
const FIN = smooth('#e0d6c2')
const GLASS = polished('#23465c')
const FRONT = polished('#2c5368')
const JOINT = smooth('#a79c87')
const LOUVRE = smooth('#988d79')
const ROOF = smooth('#a79d8b')

/** Close together where the shape changes quickly. */
const LEVELS = [
  ...[12, 16, 19, 23, 27, 31, 35, 39, 43, 47, 51, 55, 59, 64, 69, 74, 79, 84, 88, 92, 98, 105],
  ...[120, 135, 150, 161, 165, 166.5, 168, 169.2, 170],
] as const

/** Metres: how far the glass lies behind the blades, the edge of a blade, and the thin fins on the glass. */
const DEEP = { window: 1.1, front: 2 } as const
const BLADE_EDGE = 0.95
const FINS = { every: 1.25, wide: 0.16, deep: 0.5 } as const
const FRONT_FINS = { every: 2.3, wide: 0.42, deep: 1.1 } as const
/** The dark lines between the white panels, in metres. */
const JOINTS = { every: 2.1, wide: 0.07, high: 0.09, out: 0.03 } as const
/** Metres from floor to floor. */
const FLOOR = 4.3

/** What you see of a window at one height: where its glass begins and ends, in metres along its side. */
interface Pane {
  readonly side: Side
  readonly up: number
  readonly length: number
  readonly from: number
  readonly to: number
  readonly deep: number
}

/** A place `along` a side, `back` metres behind it. Clockwise, the inside is on the right. */
function placeOn(
  { from, to }: Side,
  length: number,
  along: number,
  back: number,
  up: number,
): Local {
  const [ux, uy] = length > 1e-6 ? [(to[0] - from[0]) / length, (to[1] - from[1]) / length] : [0, 0]
  const [east, north] = [from[0] + ux * along + uy * back, from[1] + uy * along - ux * back]
  // The front of this model is the south, so that its directions are those of the map.
  return [east, -north, up]
}

function paneOf(side: Side, up: number): Pane {
  const length = Math.hypot(side.to[0] - side.from[0], side.to[1] - side.from[1])
  const middle = length / 2
  const share =
    side.kind === 'front'
      ? Math.sqrt(rising(UP.point - 6, UP.front, up)) * (up > UP.point ? 1 : 0)
      : rising(UP.lower, UP.open, up)
  const half = side.kind === 'blade' ? 0 : Math.max(0, middle - BLADE_EDGE / 2) * share
  const most = side.kind === 'front' ? DEEP.front : DEEP.window
  return {
    ...{ side, up, length, from: middle - half, to: middle + half },
    deep: Math.min(most, half * 0.8),
  }
}

/** برج البنك المركزي by زها حديد: white blades that open from a closed foot into tall windows. */
export function addTower(model: Shaper, near: Shaper): void {
  const rings = LEVELS.map((up) => outlineAt(up).map((side) => paneOf(side, up)))
  const last = rings.length - 1
  for (let level = 0; level < last; level++)
    rings[level]?.forEach((low, k) => {
      const high = rings[level + 1]?.[k]
      if (high) addPiece(model, near, low, high)
    })
  const roof = outlineAt(UP.top).flatMap(({ from }) => [from[0], -from[1]])
  model.plate([roof], UP.top, ROOF)
  addLouvres(near)
}

/** A flat piece between two heights. Clockwise on the map is from right to left for somebody who stands outside. */
function strip(
  model: Shaper,
  low: readonly [Local, Local],
  high: readonly [Local, Local],
  stuff: Stuff,
) {
  const wide = (a: Local, b: Local): number => Math.hypot(a[0] - b[0], a[1] - b[1])
  const [below, above] = [wide(...low) > 0.02, wide(...high) > 0.02]
  if (below && above) model.face([low[1], low[0], high[0], high[1]], stuff)
  else if (below) model.face([low[1], low[0], high[0]], stuff)
  else if (above) model.face([low[0], high[0], high[1]], stuff)
}

/** The two halves of a blade lie behind each other, and the inner one ends closer to the middle of the tower. */
const isInner = ({ from, to, second }: Side): boolean =>
  second === true
    ? Math.hypot(...to) < Math.hypot(...from)
    : Math.hypot(...from) < Math.hypot(...to)

function addPiece(model: Shaper, near: Shaper, low: Pane, high: Pane): void {
  const { kind } = low.side
  const at = (pane: Pane, along: number, back = 0): Local =>
    placeOn(pane.side, pane.length, along, back, pane.up)
  if (kind === 'blade') {
    strip(
      model,
      [at(low, 0), at(low, low.length)],
      [at(high, 0), at(high, high.length)],
      isInner(low.side) ? CREASE : WHITE,
    )
    addJoints(near, low, high)
    return
  }
  strip(model, [at(low, 0), at(low, low.from)], [at(high, 0), at(high, high.from)], EDGE)
  strip(
    model,
    [at(low, low.to), at(low, low.length)],
    [at(high, high.to), at(high, high.length)],
    EDGE,
  )
  if (low.to - low.from < 0.02 && high.to - high.from < 0.02) return
  const pane = (from: (p: Pane) => Local, to: (p: Pane) => Local, stuff: Stuff): void =>
    strip(model, [from(low), to(low)], [from(high), to(high)], stuff)
  // The glass, and the sides of the blades that you see beside it.
  pane(
    (p) => at(p, p.from, p.deep),
    (p) => at(p, p.to, p.deep),
    kind === 'front' ? FRONT : GLASS,
  )
  pane(
    (p) => at(p, p.from),
    (p) => at(p, p.from, p.deep),
    SHADE,
  )
  pane(
    (p) => at(p, p.to, p.deep),
    (p) => at(p, p.to),
    SHADE,
  )
  addFins(model, low, high, kind === 'front' ? FRONT_FINS : FINS)
  addFloors(model, low, high)
}

/** Thin upright fins on the glass. They keep their distance, so the narrow end of a window cuts them off. */
function addFins(
  model: Shaper,
  low: Pane,
  high: Pane,
  { every, wide, deep }: { readonly every: number; readonly wide: number; readonly deep: number },
): void {
  const reach = Math.min(low.to - low.from, high.to - high.from) / 2 - wide
  const at = (pane: Pane, along: number, out: number): Local =>
    placeOn(
      pane.side,
      pane.length,
      pane.length / 2 + along,
      pane.deep - Math.min(out, pane.deep),
      pane.up,
    )
  for (let step = -Math.floor(reach / every); step * every <= reach; step++) {
    const [left, right] = [step * every - wide / 2, step * every + wide / 2]
    const face = (a: number, b: number, from: number, to: number): void =>
      strip(model, [at(low, a, from), at(low, b, to)], [at(high, a, from), at(high, b, to)], FIN)
    face(left, right, deep, deep)
    face(left, left, 0, deep)
    face(right, right, deep, 0)
  }
}

/** The dark line of every floor behind the fins. */
function addFloors(model: Shaper, low: Pane, high: Pane): void {
  const out = 0.05
  for (let up = Math.ceil(low.up / FLOOR) * FLOOR; up < high.up - 0.5; up += FLOOR) {
    const along = (height: number, end: 'from' | 'to'): Local => {
      const share = (height - low.up) / (high.up - low.up)
      const [a, b] = [low, high].map((pane) =>
        placeOn(pane.side, pane.length, pane[end], Math.max(0, pane.deep - out), pane.up),
      ) as [Local, Local]
      return [a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share, height]
    }
    strip(
      model,
      [along(up, 'from'), along(up, 'to')],
      [along(up + 0.45, 'from'), along(up + 0.45, 'to')],
      SHADE,
    )
  }
}

/** Dark openings for air in the white foot, one in every blade, as in the photos of 2024. */
function addLouvres(model: Shaper): void {
  const top = 43
  const levels = LEVELS.filter((up) => up <= top)
  const count = outlineAt(UP.foot).length
  for (let k = 0; k < count; k += 4) {
    const edges = levels.map((up) => {
      const side = outlineAt(up)[k]
      if (!side) return null
      const length = Math.hypot(side.to[0] - side.from[0], side.to[1] - side.from[1])
      const half = ((top - up) / (top - UP.foot)) * length * 0.2
      const at = (share: number): Local =>
        placeOn(side, length, length / 2 + share * half, -0.06, up)
      return [at(-1), at(1)] as const
    })
    for (let i = 0; i + 1 < edges.length; i++) {
      const [low, high] = [edges[i], edges[i + 1]]
      if (low && high) strip(model, low, high, LOUVRE)
    }
  }
}

/** The lines between the white panels. They keep their share of a blade, so they bend together with it. */
function addJoints(model: Shaper, low: Pane, high: Pane): void {
  const at = (pane: Pane, along: number): Local =>
    placeOn(pane.side, pane.length, along, -JOINTS.out, pane.up)
  const count = Math.round(Math.max(low.length, high.length) / JOINTS.every)
  for (let i = 1; i < count; i++) {
    const [a, b] = [(low.length * i) / count, (high.length * i) / count]
    strip(
      model,
      [at(low, a - JOINTS.wide / 2), at(low, a + JOINTS.wide / 2)],
      [at(high, b - JOINTS.wide / 2), at(high, b + JOINTS.wide / 2)],
      JOINT,
    )
  }
  if (high.up - low.up < 2 || Math.min(low.length, high.length) < 0.5) return
  const rows = Math.round((high.up - low.up) / FLOOR) || 1
  for (let row = 0; row < rows; row++) {
    const edge = (share: number): [Local, Local] => {
      const ends = [low, high].map((pane) => [at(pane, 0), at(pane, pane.length)] as const)
      const [[a, b], [c, d]] = ends as [readonly [Local, Local], readonly [Local, Local]]
      const between = (p: Local, q: Local): Local => [
        p[0] + (q[0] - p[0]) * share,
        p[1] + (q[1] - p[1]) * share,
        p[2] + (q[2] - p[2]) * share,
      ]
      return [between(a, c), between(b, d)]
    }
    const share = row / rows
    strip(model, edge(share), edge(share + JOINTS.high / (high.up - low.up)), JOINT)
  }
}
