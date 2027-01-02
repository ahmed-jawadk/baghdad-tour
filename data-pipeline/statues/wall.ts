import { Clay, type Box } from './clay.ts'
import { bar, boxAround, curve, onto, seam, type Region } from './cloth.ts'
import { add, scale, turned, type Quat, type Vec } from './vector.ts'

/** A place on the wall: metres from its left end, and from its lower edge. */
export type Spot = readonly [along: number, up: number]
/** A place on a limb: along, up, out of the wall, and how thick it is there. */
export type Joint = readonly [along: number, up: number, out: number, thick: number]

export interface Plate {
  /** Metres that it stands out of the wall. */
  readonly out: number
  /** How far its edge is rounded, at most `out`. */
  readonly round?: number
  /** How far it flows into the metal around it. */
  readonly melt?: number
  /** True for cut sheets. All others have a soft outline through their corners. */
  readonly sharp?: boolean
}

/** Something that was sculpted at the size of a living person, ready to be put on the wall. */
export interface Cast {
  readonly clay: Clay
  /** The place that goes to `at`. */
  readonly origin: Vec
}
export interface Put {
  readonly at: Vec
  /** How many times larger it becomes. */
  readonly size: number
  readonly turn?: Quat
  readonly mirrored?: boolean
  readonly melt?: number
}

/** A relief is flatter than the person it shows. */
const FLAT = 0.62
/** The metal ends a little inside the stone. */
const BACK = -0.07

/** Clay on a wall, for the figures of a relief. Everything grows out of the stone towards the viewer. */
export class Wall {
  readonly clay: Clay
  private readonly cell: number

  constructor(cell: number, [left, low]: Spot, [right, high]: Spot, box?: Box) {
    this.cell = cell
    this.clay = new Clay(
      ...(box ?? [
        [left, low, BACK],
        [right, high, 0.95],
      ]),
      cell,
    )
  }

  add(region: Region, melt: number, from: Vec, to: Vec): this {
    this.clay.work((d, x, y, z) => blended(d, region(x, y, z), melt), from, to)
    return this
  }

  /** A piece of metal with a drawn outline and soft edges. */
  plate(outline: readonly Spot[], { out, round = out * 0.8, melt = 0.03, sharp }: Plate): this {
    const line = sharp ? outline : closed(outline)
    const edge = this.drawn(line)
    const [low, high] = boxAround(
      line.map(([x, y]): Vec => [x, y, 0]),
      0.1,
    )
    const soft = Math.min(round, out)
    return this.add(
      (x, y, z) => {
        const [a, b] = [edge(x, y) + soft, z - out + soft]
        const corner = Math.hypot(Math.max(a, 0), Math.max(b, 0))
        return corner + Math.min(Math.max(a, b), 0) - soft
      },
      melt,
      [low[0], low[1], BACK],
      [high[0], high[1], out + 0.1],
    )
  }

  /** An arm, a leg or a roll of cloth through a few places. */
  limb(joints: readonly Joint[], melt = 0.1): this {
    const places = curve(
      joints.map(([x, y, z]): Vec => [x, y, z]),
      14,
    )
    const thick = curve(
      joints.map((joint, i): Vec => [i, joint[3], 0]),
      14,
    )
    const shape = bar(places.map((p, i) => [...p, thick[i]?.[1] ?? 0] as const))
    const most = Math.max(...joints.map((joint) => joint[3]))
    return this.add(shape, melt, ...boxAround(places, most + 0.1))
  }

  /** An egg, for a belly, a knee or a stone. */
  egg([x, y, z]: Vec, [rx, ry, rz]: Vec, melt = 0.04, degrees = 0): this {
    const small = Math.min(rx, ry, rz)
    const [c, s] = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)]
    const reach = Math.max(rx, ry, rz) + 0.1
    return this.add(
      (px, py, pz) => {
        const [a, b] = [px - x, py - y]
        return (Math.hypot((a * c + b * s) / rx, (b * c - a * s) / ry, (pz - z) / rz) - 1) * small
      },
      melt,
      sub3([x, y, z], reach),
      add([x, y, z], [reach, reach, reach]),
    )
  }

  /** Opens a hole with an oval outline down to the stone. */
  hole([x, y]: Spot, [rx, ry]: Spot): this {
    const reach = Math.max(rx, ry) + 0.1
    this.clay.work(
      (d, px, py) => Math.max(d, (1 - Math.hypot((px - x) / rx, (py - y) / ry)) * Math.min(rx, ry)),
      [x - reach, y - reach, BACK],
      [x + reach, y + reach, 0.95],
    )
    return this
  }

  /** Draws on the finished surface. A negative `high` cuts a groove. */
  line(points: readonly Spot[], wide: number, high: number): this {
    const drawn = curve(
      points.map(([x, y]): Vec => [x, y, 0.9]),
      8,
    )
    const line = onto(this.clay, drawn, [0, 0, -1])
    // A line that falls off the edge of a figure would jump to the stone.
    if (line.length > 1) seam(this.clay, line, wide, high)
    return this
  }

  /** Puts a finished head, hand or body in its place. */
  put({ clay, origin }: Cast, { at, size, turn = [0, 0, 0, 1], mirrored, melt = 0.05 }: Put): this {
    const back: Quat = [-turn[0], -turn[1], -turn[2], turn[3]]
    const side = mirrored ? -1 : 1
    const [low, high] = placed(clay, origin, at, size, turn, side)
    this.clay.work(
      (d, x, y, z) => {
        const [a, b, c] = turned(back, [
          (x - at[0]) / size,
          (y - at[1]) / size,
          (z - at[2]) / size / FLAT,
        ])
        const near = clay.at(a * side + origin[0], b + origin[1], c + origin[2])
        // Outside its own block nothing is known, and far away does not matter.
        return near > 1 ? d : blended(d, near * size * 0.85, melt)
      },
      low,
      high,
    )
    return this
  }

  /** Measures how far each place is from an outline, once for the whole wall, because every layer of cubes asks. */
  private drawn(line: readonly Spot[]): (x: number, y: number) => number {
    const reach = 0.16
    const [xs, ys] = [line.map(([x]) => x), line.map(([, y]) => y)]
    const [left, low] = [Math.min(...xs) - reach, Math.min(...ys) - reach]
    const wide = Math.ceil((Math.max(...xs) + reach - left) / this.cell) + 2
    const tall = Math.ceil((Math.max(...ys) + reach - low) / this.cell) + 2
    const field = new Float32Array(wide * tall)
    for (let j = 0; j < tall; j++)
      for (let i = 0; i < wide; i++)
        field[j * wide + i] = toOutline(line, left + i * this.cell, low + j * this.cell)
    return (x, y) => {
      const [u, v] = [(x - left) / this.cell, (y - low) / this.cell]
      const [i, j] = [Math.floor(u), Math.floor(v)]
      if (i < 0 || j < 0 || i > wide - 2 || j > tall - 2) return reach
      const [a, b] = [u - i, v - j]
      const at = (k: number): number => field[k] ?? 0
      const here = j * wide + i
      return (
        (at(here) * (1 - a) + at(here + 1) * a) * (1 - b) +
        (at(here + wide) * (1 - a) + at(here + wide + 1) * a) * b
      )
    }
  }
}

const sub3 = ([x, y, z]: Vec, by: number): Vec => [x - by, y - by, z - by]

/** As `blend` in clay.ts, but quick for the many cubes that are far from both surfaces. */
function blended(a: number, b: number, melt: number): number {
  const apart = Math.abs(a - b)
  if (melt <= 0 || apart >= melt) return Math.min(a, b)
  const near = (melt - apart) / melt
  return Math.min(a, b) - near * near * melt * 0.25
}

/** A soft closed curve through the corners of an outline. */
function closed(outline: readonly Spot[]): Spot[] {
  const [first, second, last] = [outline[0], outline[1], outline.at(-1)]
  if (!first || !second || !last) return [...outline]
  const around = [last, ...outline, first, second].map(([x, y]): Vec => [x, y, 0])
  // The first and the last piece only tell the curve where it comes from and where it goes.
  return curve(around, 5)
    .slice(5, -6)
    .map(([x, y]): Spot => [x, y])
}

/** Metres to the edge of an outline, negative inside. */
function toOutline(line: readonly Spot[], x: number, y: number): number {
  let [best, inside] = [Infinity, false]
  for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
    const [[ax, ay], [bx, by]] = [line[i] ?? [0, 0], line[j] ?? [0, 0]]
    const [dx, dy] = [bx - ax, by - ay]
    const t = Math.max(
      0,
      Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1e-9)),
    )
    best = Math.min(best, (x - ax - dx * t) ** 2 + (y - ay - dy * t) ** 2)
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside
  }
  return Math.sqrt(best) * (inside ? -1 : 1)
}

/** The box on the wall around something that was turned and made larger. */
function placed(
  clay: Clay,
  origin: Vec,
  at: Vec,
  size: number,
  turn: Quat,
  side: number,
): [Vec, Vec] {
  const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((i): Vec => {
    const [x, y, z] = [0, 1, 2].map((k) => {
      const more = (i >> k) & 1 ? (clay.size[k as 0] - 1) * clay.cell : 0
      return clay.low[k as 0] + more - (origin[k as 0] ?? 0)
    }) as [number, number, number]
    const [a, b, c] = scale(turned(turn, [x * side, y, z]), size)
    return add(at, [a, b, c * FLAT])
  })
  return boxAround(corners, 0)
}
