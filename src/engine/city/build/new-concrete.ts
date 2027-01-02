/** What makes the flyover and the underpasses of ساحة النسور look different from all others. */
import { GROUND_COLOURS } from '@/config/city.ts'
import { NEW_CONCRETE } from '@/config/new-concrete.ts'
import type { RoadPiece } from '@/shared/tile.ts'
import type { BoxWriter } from './box-writer.ts'
import { surfaceHeight } from './ground.ts'
import { rgb, type Corner, type MeshWriter, type Rgb } from './mesh-writer.ts'
import { triangulate } from './polygon.ts'
import { DECK_EDGE, RAILING, runs, type Railing } from './railings.ts'
import { beside, divided, type RibbonStop } from './ribbon.ts'
import { addPlate, addSide, FLAT } from './strips.ts'

export const concreteOf = ({ finish }: RoadPiece): Rgb =>
  rgb(finish ? NEW_CONCRETE.colour : GROUND_COLOURS.concrete)

const minus = (a: Corner, b: Corner): Corner => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const cross = (a: Corner, b: Corner): Corner => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
const unit = ([x, y, z]: Corner): Corner => {
  const length = Math.hypot(x, y, z) || 1
  return [x / length, y / length, z / length]
}

type Four = readonly [Corner, Corner, Corner, Corner]

/** A flat piece with four corners, turned so that its front looks away from `inside`. */
function addFace(mesh: MeshWriter, corners: Four, inside: Corner, colour: Rgb): void {
  const [a, b, c, d] = corners
  const normal = unit(cross(minus(b, a), minus(c, a)))
  const out = minus(a, inside)
  const away = normal[0] * out[0] + normal[1] * out[1] + normal[2] * out[2] >= 0
  const facing: Corner = away ? normal : [-normal[0], -normal[1], -normal[2]]
  mesh.quad(away ? corners : [d, c, b, a], facing, colour, 'concrete', FLAT)
}

/** Painted stones in two colours along both edges of a road. `side` is the face of the wall behind them. */
export function addKerbs(
  mesh: MeshWriter,
  stops: readonly RibbonStop[],
  side: number,
  edge: number,
  high: number,
): void {
  const way = Math.sign(side)
  const [left, right] = way > 0 ? [side, edge] : [edge, side]
  const places = divided(stops, NEW_CONCRETE.kerb.stone)
  const paints = NEW_CONCRETE.kerb.colours.map(rgb)
  places.slice(1).forEach((to, i) => {
    const stone = [places[i] ?? to, to]
    const paint = paints[i % paints.length]
    if (!paint) return
    addSide(mesh, stone, edge, (s) => [s.height - 0.05, s.height + high], paint, true)
    addPlate(mesh, stone, left, right, (s) => s.height + high, paint, 1)
  })
}

/** The deck of a new bridge: a thin slab on a row of girders, and it reaches over the outer ones. */
export function addWingedDeck(
  mesh: MeshWriter,
  stops: readonly RibbonStop[],
  half: number,
  under: (stop: RibbonStop) => number,
  colour: Rgb,
): void {
  const { wing, girders } = NEW_CONCRETE
  const slab = (stop: RibbonStop): number => Math.max(under(stop), stop.height - wing.thick)
  for (const side of [half, -half]) addSide(mesh, stops, side, (s) => [slab(s), s.height], colour)
  addPlate(mesh, stops, half, -half, slab, colour, -1)
  const first = half - wing.wide - girders.wide / 2
  for (let i = 0; i < girders.count; i++) {
    const middle = first * (1 - (2 * i) / (girders.count - 1))
    const [left, right] = [middle + girders.wide / 2, middle - girders.wide / 2]
    addSide(mesh, stops, left, (s) => [under(s), slab(s)], colour, left < 0)
    addSide(mesh, stops, right, (s) => [under(s), slab(s)], colour, right > 0)
    addPlate(mesh, stops, left, right, under, colour, -1)
  }
}

/** True when `other` leads the other way. */
function isOpposite(stops: readonly RibbonStop[], { points }: RoadPiece): boolean {
  const [a, b] = [stops[0], stops.at(-1)]
  if (!a || !b) return false
  const [dx, dy] = [
    (points.at(-2) ?? 0) - (points[0] ?? 0),
    (points.at(-1) ?? 0) - (points[1] ?? 0),
  ]
  const along = (b.x - a.x) * dx + (b.y - a.y) * dy
  return along < -0.8 * Math.hypot(b.x - a.x, b.y - a.y) * Math.hypot(dx, dy)
}

/** A stop with the room between this deck and the one of the other direction. */
interface Gap {
  readonly stop: RibbonStop
  readonly wide: number
}

/** Where both directions of a flyover run side by side, the space between them belongs to the deck. */
function gapsBeside(
  { side, stops }: Railing,
  road: RoadPiece,
  around: readonly RoadPiece[],
): Gap[][] {
  const twins = around.filter((r) => r !== road && r.finish && r.bridge && isOpposite(stops, r))
  if (twins.length === 0) return []
  const wideAt = (stop: RibbonStop): number => {
    for (let wide = 0.3; wide < NEW_CONCRETE.widestGap; wide += 0.1)
      for (const twin of twins) {
        const height = surfaceHeight(
          twin,
          ...beside(stop, side + Math.sign(side) * wide),
          -DECK_EDGE,
        )
        if (height !== null && Math.abs(height - stop.height) < 0.6) return wide
      }
    return 0
  }
  return runs(
    divided(stops, 10).map((stop) => ({ stop, wide: wideAt(stop) })),
    ({ wide }) => wide > 0,
  )
}

/** The middle of a flyover with its lamps. Each direction brings its own half. */
export function addMiddle(
  mesh: MeshWriter,
  railing: Railing,
  road: RoadPiece,
  around: readonly RoadPiece[],
): void {
  const { side } = railing
  const way = Math.sign(side)
  const colour = concreteOf(road)
  for (const run of gapsBeside(railing, road, around)) {
    run.slice(1).forEach((to, i) => {
      const from = run[i] ?? to
      const corner = ({ stop, wide }: Gap, far: boolean, up: number): Corner => [
        ...beside(stop, side + (far ? way * (wide / 2 + 0.06) : 0)),
        stop.height + up,
      ]
      for (const [up, inside] of [
        [RAILING, -1],
        [-NEW_CONCRETE.wing.thick, 1],
      ] as const) {
        const four: Four = [
          corner(from, false, up),
          corner(to, false, up),
          corner(to, true, up),
          corner(from, true, up),
        ]
        addFace(mesh, four, [four[0][0], four[0][1], four[0][2] + inside], colour)
      }
    })
    // One lamp for both directions, so only one of them brings it.
    for (const { x, y, t, a, b } of placesAlong(
      run.map(({ stop }) => stop),
      NEW_CONCRETE.lamp.every,
      0.5,
    )) {
      const [first, last] = [run[0]?.stop, run.at(-1)?.stop]
      if (!first || !last || last.x < first.x) continue
      const wide = run.find(({ stop }) => stop === a)?.wide ?? 0
      const [dx, dy] = [b.x - a.x, b.y - a.y]
      const length = Math.hypot(dx, dy) || 1
      const aside = side + (way * wide) / 2
      const [left, front] = [-dy / length, dx / length]
      const foot: Corner = [
        x + left * aside,
        y + front * aside,
        a.height + (b.height - a.height) * t + RAILING,
      ]
      addLamp(mesh, foot, [left, front])
    }
  }
}

/** True below the middle of such a flyover. Trees would grow through it. */
export const isBelowMiddle = (x: number, y: number, around: readonly RoadPiece[]): boolean =>
  around.filter(
    (road) =>
      road.finish &&
      road.bridge &&
      (surfaceHeight(road, x, y, -DECK_EDGE - NEW_CONCRETE.widestGap) ?? 0) > 1,
  ).length > 1

interface Along {
  readonly x: number
  readonly y: number
  /** Share of the way from one stop to the next. */
  readonly t: number
  readonly a: RibbonStop
  readonly b: RibbonStop
}

/**
 * Places that are `every` metres apart, counted on the map and not from the start of the road. So both directions, and
 * the pieces in two tiles, agree where the next one is. `shift` is a share of that distance.
 */
export function placesAlong(stops: readonly RibbonStop[], every: number, shift: number): Along[] {
  return stops.slice(1).flatMap((b, i) => {
    const a = stops[i] ?? b
    const length = Math.hypot(b.x - a.x, b.y - a.y) || 1
    const flip = b.x < a.x ? -1 : 1
    const [ux, uy] = [((b.x - a.x) / length) * flip, ((b.y - a.y) / length) * flip]
    const count = ({ x, y }: RibbonStop): number => (x * ux + y * uy) / every - shift
    const [from, to] = [count(a), count(b)]
    const [low, high] = [Math.min(from, to), Math.max(from, to)]
    const first = Math.floor(low) + 1
    return Array.from({ length: Math.max(0, Math.floor(high) - first + 1) }, (_, k): Along => {
      const t = (first + k - from) / (to - from)
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, t, a, b }
    })
  })
}

/** A bar with four sides between two places. */
function addBar(mesh: MeshWriter, from: Corner, to: Corner, thick: number, colour: Rgb): void {
  const way = unit(minus(to, from))
  const side = unit(cross(way, Math.abs(way[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]))
  const over = cross(way, side)
  const corner = (end: Corner, p: number, q: number): Corner => [
    end[0] + ((side[0] * p + over[0] * q) * thick) / 2,
    end[1] + ((side[1] * p + over[1] * q) * thick) / 2,
    end[2] + ((side[2] * p + over[2] * q) * thick) / 2,
  ]
  const around = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ] as const
  around.forEach(([p, q], i) => {
    const [r, s] = around[(i + 1) % 4] ?? [p, q]
    addFace(
      mesh,
      [corner(from, p, q), corner(from, r, s), corner(to, r, s), corner(to, p, q)],
      from,
      colour,
    )
  })
}

/** A high post whose two arms curve over both directions. */
function addLamp(mesh: MeshWriter, [x, y, up]: Corner, [ax, ay]: readonly [number, number]): void {
  const { post, arm, head, colour } = NEW_CONCRETE.lamp
  const paint = rgb(colour)
  const at = (aside: number, high: number): Corner => [x + ax * aside, y + ay * aside, up + high]
  addBar(mesh, at(0, 0), at(0, arm[0][1]), post, paint)
  for (const way of [1, -1]) {
    arm.slice(1).forEach(([aside, high], i) => {
      const [before, low] = arm[i] ?? arm[0]
      addBar(mesh, at(way * before, low), at(way * aside, high), post * 0.6, paint)
    })
    const [aside, high] = arm[3]
    addBar(mesh, at(way * aside, high), at(way * (aside + head), high), post * 1.5, paint)
  }
}

interface Pier {
  readonly x: number
  readonly y: number
  /** Direction of the road, in radians anticlockwise from east. */
  readonly turn: number
  /** The lower side of the deck. */
  readonly top: number
  /** Half the width of the deck. */
  readonly half: number
  readonly colour: Rgb
}

/** A pier like a Y: one broad leg, and two arms that carry the whole width of the deck. */
export function addPierY(mesh: MeshWriter, boxes: BoxWriter, pier: Pier): void {
  const { x, y, turn, top, colour } = pier
  const { foot, shoulder, thick, arms, gap, gapHalf } = NEW_CONCRETE.pier
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  const wide = pier.half - NEW_CONCRETE.wing.wide
  const ground = -0.3
  const outline = [
    ...[-foot, ground, foot, ground, shoulder, top - arms[0], wide, top - arms[1]],
    ...[wide, top + 0.05, -wide, top + 0.05, -wide, top - arms[1], -shoulder, top - arms[0]],
  ]
  // A low pier near the end of the bridge has no room for a gap.
  const open = top - gap[1] > 0.8
  const hole = [-gapHalf, top - gap[0], gapHalf, top - gap[0], 0, top - gap[1]]
  const rings = open ? [outline, hole] : [outline]
  const place = (across: number, along: number, up: number): Corner => [
    x - s * across + c * along,
    y + c * across + s * along,
    up,
  ]
  const { points, index } = triangulate(rings)
  for (const way of [1, -1]) {
    const placed = Array.from({ length: points.length / 2 }, (_, i) =>
      mesh.corner(
        place(points[i * 2] ?? 0, (way * thick) / 2, points[i * 2 + 1] ?? 0),
        [c * way, s * way, 0],
        colour,
        'concrete',
        FLAT[0],
      ),
    )
    for (let i = 0; i < index.length; i += 3) {
      const [p, q, r] = [0, 1, 2].map((k) => placed[index[i + k] ?? 0] ?? 0) as [
        number,
        number,
        number,
      ]
      if (way > 0) mesh.triangle(p, q, r)
      else mesh.triangle(p, r, q)
    }
  }
  rings.forEach((ring, k) => {
    for (let i = 0; i < ring.length; i += 2) {
      const [ua, za] = [ring[i] ?? 0, ring[i + 1] ?? 0]
      const [ub, zb] = [ring[(i + 2) % ring.length] ?? 0, ring[(i + 3) % ring.length] ?? 0]
      // The middle of the shape lies inside of its outline, and the middle of the gap outside of the concrete.
      const [um, zm] = k === 0 ? [0, top - arms[0]] : [0, top - 1.5]
      const four: Four = [
        place(ua, thick / 2, za),
        place(ub, thick / 2, zb),
        place(ub, -thick / 2, zb),
        place(ua, -thick / 2, za),
      ]
      const middle = place(um, 0, zm)
      const mirrored: Corner = [
        2 * four[0][0] - middle[0],
        2 * four[0][1] - middle[1],
        2 * four[0][2] - middle[2],
      ]
      addFace(mesh, four, k === 0 ? middle : mirrored, colour)
    }
  })
  // Hidden inside the leg. It is what the motorcycle bumps into.
  const high = (open ? top - gap[1] : top - arms[0]) - ground - 0.1
  if (high > 0.5)
    boxes.add({
      ...{ x, y, bottom: ground, turn, colour },
      ...{ length: thick - 0.1, depth: foot * 2 - 0.1, height: high },
    })
}

/** The walls of a new underpass: painted waves on its open ramps, and a strip of light along the top. */
export function addPaintedWalls(
  mesh: MeshWriter,
  stops: readonly RibbonStop[],
  half: number,
  top: (stop: RibbonStop) => number,
  road: RoadPiece,
): void {
  const { waves, light, kerb } = NEW_CONCRETE
  const painted = road.finish === 'waves' && !road.tunnel
  const places = painted ? divided(stops, 1) : stops
  const pale = concreteOf(road)
  /** Counted on the map, so that a wave runs on in the next tile. */
  const swing = ({ x, y }: RibbonStop): number =>
    Math.sin(x / 4.1 + y / 5.3) * 0.6 + Math.sin(x / 9.7 - y / 7.9) * 0.4
  const room = (stop: RibbonStop): number =>
    painted ? Math.max(0, top(stop) - stop.height - waves.from) : 0
  const dark = (stop: RibbonStop): number =>
    stop.height + room(stop) * (waves.share + waves.swing * swing(stop))
  const teal = (stop: RibbonStop): number =>
    dark(stop) + room(stop) * waves.band * (1 + 0.4 * swing(stop))
  const lit = (stop: RibbonStop): number =>
    Math.min(1, Math.max(0, top(stop) - stop.height - light.from) * 4)
  const lightTop = (stop: RibbonStop): number => top(stop) - light.below
  const lightFoot = (stop: RibbonStop): number => lightTop(stop) - light.high * lit(stop)
  for (const side of [half, -half]) {
    const strip = (
      from: (stop: RibbonStop) => number,
      to: (stop: RibbonStop) => number,
      colour: Rgb,
      surface: 'concrete' | 'glow' = 'concrete',
    ): void => addSide(mesh, places, side, (s) => [from(s), to(s)], colour, true, surface)
    strip((s) => s.height, dark, rgb(waves.dark))
    strip(dark, teal, rgb(waves.teal))
    strip(teal, (s) => Math.max(teal(s), lightFoot(s)), pale)
    strip(lightFoot, lightTop, rgb(light.colour), 'glow')
    strip((s) => Math.max(teal(s), lightTop(s)), top, pale)
    for (const run of runs(stops, (s) => s.height < -0.3)) {
      const edge = Math.sign(side) * (road.width / 2 - kerb.underpass.into)
      addKerbs(mesh, run, side, edge, kerb.underpass.high)
    }
  }
}
