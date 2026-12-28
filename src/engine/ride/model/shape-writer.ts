/** Builds smooth shapes such as tubes, tanks and helmets from a few lines of numbers. x is right, y up and −z forward. */
import { BufferAttribute, BufferGeometry } from 'three/webgpu'
import { rgb } from '@/engine/city/build/mesh-writer.ts'

export type Point = readonly [x: number, y: number, z: number]

/** What a shape is made of. `gloss` goes from 0 (cloth) to 1 (chrome). */
export interface Finish {
  readonly colour: string
  readonly gloss: number
  /** 1 for the headlight and 2 for the brake light. */
  readonly lamp?: number
}

/** One slice of a long shape: its middle and half its size to the side and upwards. */
export interface Slice {
  readonly at: Point
  readonly wide: number
  readonly high: number
}

export const minus = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
export const cross = (a: Point, b: Point): Point => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
export const unit = (a: Point): Point => {
  const length = Math.hypot(...a) || 1
  return [a[0] / length, a[1] / length, a[2] / length]
}
const mix = (a: Point, b: Point, t: number): Point => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
]

/** A smooth curve through all points (Catmull-Rom), with `steps` pieces between two of them. */
function smooth(slices: readonly Slice[], steps: number): Slice[] {
  if (steps <= 1) return [...slices]
  const numbers = slices.map((s) => [...s.at, s.wide, s.high])
  const out: Slice[] = []
  for (let i = 0; i + 1 < numbers.length; i++)
    for (let k = 0; k < steps + (i + 2 === numbers.length ? 1 : 0); k++) {
      const t = k / steps
      const [a, b, c, d] = [i - 1, i, i + 1, i + 2].map(
        (n) => numbers[Math.max(0, Math.min(numbers.length - 1, n))] ?? [],
      ) as [number[], number[], number[], number[]]
      const value = b.map((p, n) => {
        const [before = p, next = p, after = p] = [a[n], c[n], d[n]]
        return (
          p +
          0.5 *
            t *
            (next -
              before +
              t * (2 * before - 5 * p + 4 * next - after + t * (3 * (p - next) + after - before)))
        )
      })
      const [x = 0, y = 0, z = 0, wide = 0, high = 0] = value
      out.push({ at: [x, y, z], wide: Math.max(0.0005, wide), high: Math.max(0.0005, high) })
    }
  return out
}

/** Plain lists of numbers, so that a worker can make them too. */
export interface ShapeData {
  readonly position: number[]
  readonly normal: number[]
  readonly tint: number[]
  readonly lamp: number[]
  readonly moved: number[]
  readonly index: number[]
}

export class ShapeWriter {
  protected readonly index: number[] = []
  private readonly data: ShapeData = {
    ...{ position: [], normal: [], tint: [], lamp: [], moved: [], index: this.index },
  }
  /** Below 1, round things get fewer sides. Enough for something far away. */
  protected readonly roundness: number

  constructor(roundness = 1) {
    this.roundness = roundness
  }

  /** How many corners there are so far. */
  protected get count(): number {
    return this.data.position.length / 3
  }

  protected corner(point: Point, normal: Point, finish: Finish, moved: Point): void {
    const [red, green, blue] = rgb(finish.colour)
    this.data.position.push(...point)
    this.data.normal.push(...normal)
    this.data.tint.push(red / 255, green / 255, blue / 255, finish.gloss)
    this.data.lamp.push(finish.lamp ?? 0)
    this.data.moved.push(...moved)
  }

  private fewer(sides: number, least: number): number {
    return Math.max(Math.min(sides, least), Math.round(sides * this.roundness))
  }

  /** A surface that is a grid of points, closed in the second direction. Its normals follow the shape. */
  private grid(rows: readonly (readonly Point[])[], finish: Finish, rest = rows): void {
    const first = this.count
    const sides = rows[0]?.length ?? 0
    rows.forEach((row, i) =>
      row.forEach((point, j) => {
        const get = (r: number, s: number): Point =>
          rows[Math.max(0, Math.min(rows.length - 1, r))]?.[(s + sides) % sides] ?? point
        // All corners of a closed end lie in one point, which has no direction. The ring beside it does.
        const flat = Math.hypot(...minus(get(i, j + 1), get(i, j - 1))) < 1e-6
        const ring = flat ? (i === 0 ? 1 : i - 1) : i
        const around = minus(get(ring, j + 1), get(ring, j - 1))
        const along = minus(get(ring + 1, j), get(ring - 1, j))
        this.corner(point, unit(cross(along, around)), finish, minus(rest[i]?.[j] ?? point, point))
      }),
    )
    for (let i = 0; i + 1 < rows.length; i++)
      for (let j = 0; j < sides; j++) {
        const [a, b] = [first + i * sides + j, first + i * sides + ((j + 1) % sides)]
        this.index.push(a, a + sides, b, b, a + sides, b + sides)
      }
  }

  /**
   * A long shape through slices. `square` makes it boxier: 2 is an ellipse and 5 almost a box.
   * `rest` is the same shape in a second pose, for a leg that stands on the ground.
   */
  loft(
    slices: readonly Slice[],
    finish: Finish,
    options: {
      sides?: number
      steps?: number
      square?: number
      up?: Point
      rest?: readonly Slice[]
    } = {},
  ): void {
    const { square = 2, up = [0, 1, 0], rest } = options
    const sides = this.fewer(options.sides ?? 14, 4)
    const steps = this.fewer(options.steps ?? 4, 1)
    const rows = (list: readonly Slice[]): Point[][] => {
      const path = smooth(list, steps)
      /** The next slice that lies somewhere else. A flat side has two slices in the same place, which have no direction. */
      const other = (i: number, step: 1 | -1): Point => {
        const { at } = path[i] as Slice
        for (let k = i + step; path[k]; k += step)
          if (Math.hypot(...minus((path[k] as Slice).at, at)) > 1e-6) return (path[k] as Slice).at
        return at
      }
      const rings = path.map(({ at, wide, high }, i) => {
        const forward = unit(minus(other(i, 1), other(i, -1)))
        // A shape that runs straight up needs another direction to call "up".
        const upright: Point = Math.abs(forward[1]) > 0.92 && up[1] === 1 ? [0, 0, 1] : up
        const right = unit(cross(forward, upright))
        const over = cross(right, forward)
        return Array.from({ length: sides }, (_, j): Point => {
          const angle = (j / sides) * Math.PI * 2
          const round = (v: number): number => Math.sign(v) * Math.abs(v) ** (2 / square)
          const [p, q] = [round(Math.cos(angle)) * wide, round(Math.sin(angle)) * high]
          return [
            at[0] + right[0] * p + over[0] * q,
            at[1] + right[1] * p + over[1] * q,
            at[2] + right[2] * p + over[2] * q,
          ]
        })
      })
      // Closed ends: a slightly smaller ring and then a point, so the edge stays round.
      const cap = (ring: readonly Point[], middle: Point): Point[][] => [
        ring.map((p) => mix(p, middle, 0.35)),
        ring.map(() => middle),
      ]
      const [head, tail] = [rings[0] ?? [], rings.at(-1) ?? []]
      const [start, end]: [Point, Point] = [path[0]?.at ?? [0, 0, 0], path.at(-1)?.at ?? [0, 0, 0]]
      return [...cap(head, start).reverse(), ...rings, ...cap(tail, end)]
    }
    this.grid(rows(slices), finish, rest && rows(rest))
  }

  /** A round tube with the same thickness everywhere. */
  tube(points: readonly Point[], radius: number, finish: Finish, sides = 8, steps = 4): void {
    this.loft(
      points.map((at) => ({ at, wide: radius, high: radius })),
      finish,
      { sides, steps },
    )
  }

  /** A box with soft edges. */
  box(middle: Point, [wide, high, long]: Point, finish: Finish, square = 6): void {
    const [x, y, z] = middle
    const ends = [-1, -0.94, 0.94, 1].map((t): Slice => {
      const small = Math.abs(t) === 1 ? 0.9 : 1
      return { at: [x, y, z + (t * long) / 2], wide: (wide / 2) * small, high: (high / 2) * small }
    })
    this.loft(ends, finish, { sides: 20, steps: 1, square })
  }

  ball([x, y, z]: Point, [wide, high, long]: Point, finish: Finish): void {
    const rings = this.fewer(10, 5)
    const slices = Array.from({ length: rings + 1 }, (_, i): Slice => {
      const angle = (i / rings) * Math.PI
      const size = Math.max(0.02, Math.sin(angle))
      return { at: [x, y, z - Math.cos(angle) * long], wide: wide * size, high: high * size }
    })
    this.loft(slices, finish, { sides: 18, steps: 1 })
  }

  /** Something turned on a lathe around the x axis: radius for every place along it. */
  turned(
    [x, y, z]: Point,
    profile: readonly (readonly [along: number, radius: number])[],
    finish: Finish,
    sides = 22,
  ): void {
    this.loft(
      profile.map(([along, radius]) => ({ at: [x + along, y, z], wide: radius, high: radius })),
      finish,
      { sides, steps: 1 },
    )
  }

  /** A ring around the x axis, such as a tyre, or a part of one, such as a mudguard. Angles start at the front. */
  ring(
    [x, y, z]: Point,
    radius: number,
    [wide, high]: readonly [number, number],
    finish: Finish,
    { from = 0, to = 360, square = 2 }: { from?: number; to?: number; square?: number } = {},
  ): void {
    const count = Math.max(6, Math.round((Math.abs(to - from) / 10) * this.roundness))
    const sides = this.fewer(12, 5)
    const rows = Array.from({ length: count + 1 }, (_, i): Point[] => {
      const angle = ((from + ((to - from) * i) / count) * Math.PI) / 180
      const out: Point = [0, Math.sin(angle), -Math.cos(angle)]
      return Array.from({ length: sides }, (__, j): Point => {
        const turn = (j / sides) * Math.PI * 2
        const round = (v: number): number => Math.sign(v) * Math.abs(v) ** (2 / square)
        const away = radius + round(Math.sin(turn)) * high
        return [x - round(Math.cos(turn)) * wide, y + out[1] * away, z + out[2] * away]
      })
    })
    this.grid(rows, finish)
  }

  finish(): BufferGeometry {
    return geometryOf(this.data)
  }
}

function geometryOf({ position, normal, tint, lamp, moved, index }: ShapeData): BufferGeometry {
  const geometry = new BufferGeometry()
  const add = (name: string, values: number[], size: number): void => {
    geometry.setAttribute(name, new BufferAttribute(new Float32Array(values), size))
  }
  add('position', position, 3)
  add('normal', normal, 3)
  add('tint', tint, 4)
  add('lamp', lamp, 1)
  add('rest', moved, 3)
  geometry.setIndex(index)
  geometry.computeBoundingSphere()
  return geometry
}
