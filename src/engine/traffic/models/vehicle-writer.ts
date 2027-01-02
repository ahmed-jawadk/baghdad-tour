/** The tools for building a vehicle. x is right, y up and −z forward, and 0 lies between the axles on the ground. */
import {
  cross,
  minus,
  ShapeWriter,
  unit,
  type Finish,
  type Point,
} from '@/engine/ride/model/shape-writer.ts'

/**
 * Numbers for each corner, in groups of four: place and gloss, normal and lamp, colour and dye, first and second half of
 * a movement with the place on the sign sheet, and the joint. fleet-look.ts reads them.
 */
export const CORNER_NUMBERS = 24

export interface ModelData {
  readonly corners: Float32Array<ArrayBuffer>
  readonly index: Uint32Array<ArrayBuffer>
}

/** Colours that differ from one vehicle to the next: its paint, a second colour and the clothes. */
export const DYE = { none: 0, paint: 1, second: 2, clothes: 3 } as const
export type Dye = (typeof DYE)[keyof typeof DYE]

/** What a corner does while driving, or for which vehicles it is there at all. */
export const JOINT = {
  fixed: 0,
  /** Turns around an axle. */
  wheel: 1,
  /** Only some vehicles have it, such as a passenger. */
  maybe: 2,
} as const

/** A corner that belongs to one variant adds this to its joint, once for the first variant and twice for the second. */
export const VARIANT_STEP = 10

export interface Coat extends Finish {
  readonly dye?: Dye
}

/** A place on a silhouette: how far back and how high. */
export type Side = readonly [z: number, y: number]

/** The body of a car or a bus: the same silhouette on both sides, a bit narrower towards the roof. */
export interface Hull {
  readonly half: number
  /** Share of the full width at a height. */
  readonly taper: (y: number) => number
}

type Numbers = [number, number, number, number]
type Print = readonly [u: number, v: number]

const NOTHING: Print = [-1, -1]
const STILL: Point = [0, 0, 0]
const SIDES = [-1, 1] as const

export class VehicleWriter extends ShapeWriter {
  private readonly numbers: number[] = []
  private joint: Numbers = [0, 0, 0, 0]
  /** 0 for what every variant has, and otherwise the number of the variant plus one. */
  private owner = 0
  private print: Print = NOTHING
  private readonly dyes: Readonly<Record<string, Dye>>

  /** `dyes` turns fixed colours of a borrowed model into colours that differ. */
  constructor(roundness = 1, dyes: Readonly<Record<string, Dye>> = {}) {
    super(roundness)
    this.dyes = dyes
  }

  /** False for the version that is only seen from far away. Leave small things out then. */
  get fine(): boolean {
    return this.roundness > 0.5
  }

  protected override get count(): number {
    return this.numbers.length / CORNER_NUMBERS
  }

  protected override corner(point: Point, normal: Point, finish: Coat): void {
    const [red, green, blue] = [1, 3, 5].map(
      (i) => parseInt(finish.colour.slice(i, i + 2), 16) / 255,
    )
    const dye = finish.dye ?? this.dyes[finish.colour] ?? DYE.none
    this.numbers.push(...point, finish.gloss, ...normal, finish.lamp ?? 0)
    this.numbers.push(red ?? 0, green ?? 0, blue ?? 0, dye)
    const [joint, ...rest] = this.joint
    this.numbers.push(...STILL, this.print[0], ...STILL, this.print[1])
    this.numbers.push(joint + this.owner * VARIANT_STEP, ...rest)
  }

  model(): ModelData {
    return { corners: new Float32Array(this.numbers), index: new Uint32Array(this.index) }
  }

  private during(joint: Numbers, draw: () => void): void {
    const before = this.joint
    this.joint = joint
    draw()
    this.joint = before
  }

  /** Everything drawn inside turns like a wheel with this radius around an axle at z and y. */
  rolling([z, y]: Side, radius: number, draw: () => void): void {
    this.during([JOINT.wheel, y, z, radius], draw)
  }

  /** One half of all vehicles gets the first drawing and the other half the second. */
  eitherOr(first: () => void, second: () => void): void {
    this.only(0, first)
    this.only(1, second)
  }

  /** Everything drawn inside belongs to one variant, also its wheels. */
  only(variant: number, draw: () => void): void {
    const before = this.owner
    this.owner = variant + 1
    draw()
    this.owner = before
  }

  /** Only this share of all vehicles has it. */
  maybe(draw: () => void, share = 0.6): void {
    this.during([JOINT.maybe, share, 0, 0], draw)
  }

  /**
   * Something that moves in a circle again and again, such as legs. `draw` shows one moment, from 0 to 2π. Four moments
   * are enough to work out how every corner swings, and the graphics card does the rest.
   */
  cycle(draw: (shape: VehicleWriter, moment: number) => void): void {
    const moments = [0, 1, 2, 3].map((quarter) => {
      const shape = new VehicleWriter(this.roundness, this.dyes)
      shape.joint = this.joint
      shape.owner = this.owner
      draw(shape, (quarter * Math.PI) / 2)
      return shape
    })
    const [a, b, c, d] = moments.map(({ numbers }) => numbers) as [
      number[],
      number[],
      number[],
      number[],
    ]
    const first = this.count
    for (let i = 0; i < a.length; i += CORNER_NUMBERS) {
      const corner = a.slice(i, i + CORNER_NUMBERS)
      for (let k = 0; k < 3; k++) {
        const at = (list: number[], group: number): number => list[i + group * 4 + k] ?? 0
        corner[k] = (at(a, 0) + at(b, 0) + at(c, 0) + at(d, 0)) / 4
        corner[12 + k] = (at(a, 0) - at(c, 0)) / 2
        corner[16 + k] = (at(b, 0) - at(d, 0)) / 2
      }
      // What only swings keeps one direction. What goes all the way round, such as a pedal, has none, so take the first.
      const normals = moments.map(({ numbers }): Point => [
        numbers[i + 4] ?? 0,
        numbers[i + 5] ?? 0,
        numbers[i + 6] ?? 0,
      ])
      const sum = normals.reduce((x, y): Point => [x[0] + y[0], x[1] + y[1], x[2] + y[2]], STILL)
      corner.splice(4, 3, ...(Math.hypot(...sum) > 1.6 ? unit(sum) : (normals[0] ?? STILL)))
      this.numbers.push(...corner)
    }
    this.index.push(...(moments[0]?.index ?? []).map((i) => i + first))
  }

  /** A flat surface with straight edges. `out` says roughly where its front looks. */
  face(points: readonly Point[], finish: Coat, out: Point, prints?: readonly Print[]): void {
    const [a, b, c] = points
    if (!a || !b || !c) return
    let normal = unit(cross(minus(b, a), minus(c, a)))
    const turned = normal[0] * out[0] + normal[1] * out[1] + normal[2] * out[2] < 0
    if (turned) normal = [-normal[0], -normal[1], -normal[2]]
    const first = this.count
    points.forEach((point, i) => {
      this.print = prints?.[i] ?? NOTHING
      this.corner(point, normal, finish)
    })
    this.print = NOTHING
    for (let i = 1; i + 1 < points.length; i++)
      this.index.push(first, first + (turned ? i + 1 : i), first + (turned ? i : i + 1))
  }

  /** A box with sharp edges: cheap, for everything small and straight. */
  block([x, y, z]: Point, [wide, high, long]: Point, finish: Coat): void {
    const [w, h, l] = [wide / 2, high / 2, long / 2]
    const at = (a: number, b: number, c: number): Point => [x + a * w, y + b * h, z + c * l]
    for (const s of SIDES) {
      this.face([at(s, -1, -1), at(s, 1, -1), at(s, 1, 1), at(s, -1, 1)], finish, [s, 0, 0])
      this.face([at(-1, s, -1), at(1, s, -1), at(1, s, 1), at(-1, s, 1)], finish, [0, s, 0])
      this.face([at(-1, -1, s), at(1, -1, s), at(1, 1, s), at(-1, 1, s)], finish, [0, 0, s])
    }
  }

  /** Text from the sign sheet on a flat board. `up` is half its height and `right` half its width, seen from the front. */
  text(middle: Point, right: Point, up: Point, place: readonly number[], finish: Coat): void {
    const [left = 0, top = 0, wide = 0, high = 0] = place
    const at = (r: number, u: number): Point => [
      middle[0] + right[0] * r + up[0] * u,
      middle[1] + right[1] * r + up[1] * u,
      middle[2] + right[2] * r + up[2] * u,
    ]
    this.face([at(-1, 1), at(1, 1), at(1, -1), at(-1, -1)], finish, cross(right, up), [
      [left, top],
      [left + wide, top],
      [left + wide, top + high],
      [left, top + high],
    ])
  }

  /** A body from its silhouette, with soft edges. The silhouette runs from the front over the roof to the back. */
  hull({ half, taper }: Hull, outline: readonly Side[], finish: Coat, bevel = 0.06): void {
    const count = outline.length
    const at = (i: number): Side => outline[(i + count) % count] ?? [0, 0]
    /** Points away from the body, across the edge from one point of the silhouette to the next. */
    const edge = (i: number): Side => {
      const [[az, ay], [bz, by]] = [at(i), at(i + 1)]
      const length = Math.hypot(bz - az, by - ay) || 1
      return [-(by - ay) / length, (bz - az) / length]
    }
    const middle = outline.reduce<Side>(
      ([z, y], [pz, py]) => [z + pz / count, y + py / count],
      [0, 0],
    )
    const wide = (y: number): number => half * taper(y)
    const inner = outline.map(([z, y], i): Side => {
      const [a, b] = [edge(i - 1), edge(i)]
      const [nz, ny] = [a[0] + b[0], a[1] + b[1]]
      const length = Math.hypot(nz, ny) || 1
      return [z - (nz / length) * bevel, y - (ny / length) * bevel]
    })
    for (let i = 0; i < count; i++) {
      const normal = edge(i)
      // Neighbours that bend only a little look like one round surface.
      const soft = (j: number): Point => {
        const other = edge(j)
        const round = other[0] * normal[0] + other[1] * normal[1] > 0.78
        return round
          ? unit([0, other[1] + normal[1], other[0] + normal[0]])
          : [0, normal[1], normal[0]]
      }
      const [start, end] = [soft(i - 1), soft(i + 1)]
      const [[az, ay], [bz, by]] = [at(i), at(i + 1)]
      const [[cz, cy], [dz, dy]] = [inner[i] ?? [0, 0], inner[(i + 1) % count] ?? [0, 0]]
      const strip = (points: readonly (readonly [Point, Point])[]): void => {
        const first = this.count
        for (const [point, away] of points) this.corner(point, away, finish)
        const [a, b, c] = points.map(([point]) => point) as [Point, Point, Point]
        const across = cross(minus(b, a), minus(c, a))
        const away = points.reduce(
          (sum, [, n]) => sum + n[0] * across[0] + n[1] * across[1] + n[2] * across[2],
          0,
        )
        // The front of a surface is where its corners run anticlockwise.
        const order = away > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]
        this.index.push(...order.map((i) => first + i))
      }
      const [wa, wb] = [wide(ay) - bevel, wide(by) - bevel]
      strip([
        [[-wa, ay, az], start],
        [[wa, ay, az], start],
        [[wb, by, bz], end],
        [[-wb, by, bz], end],
      ])
      strip([
        [[wa, ay, az], start],
        [
          [wide(ay), cy, cz],
          [1, 0, 0],
        ],
        [
          [wide(by), dy, dz],
          [1, 0, 0],
        ],
        [[wb, by, bz], end],
      ])
      strip([
        [[-wb, by, bz], end],
        [
          [-wide(by), dy, dz],
          [-1, 0, 0],
        ],
        [
          [-wide(ay), cy, cz],
          [-1, 0, 0],
        ],
        [[-wa, ay, az], start],
      ])
      for (const s of SIDES)
        this.face(
          [
            [s * wide(middle[1]), middle[1], middle[0]],
            [s * wide(ay), cy, cz],
            [s * wide(by), dy, dz],
          ],
          finish,
          [s, 0, 0],
        )
    }
  }

  /** A flat panel on the side of a body, such as a window. `which` is 1 for the right side only. */
  side(
    { half, taper }: Hull,
    points: readonly Side[],
    finish: Coat,
    lift = 0.006,
    which: 0 | 1 | -1 = 0,
  ): void {
    for (const s of SIDES)
      if (which === 0 || which === s)
        this.face(
          points.map(([z, y]): Point => [s * (half * taper(y) + lift), y, z]),
          finish,
          [s, 0, 0],
        )
  }

  /** A panel across the front, the back or the roof, from one height of the silhouette to another. */
  across(
    [az, ay]: Side,
    [bz, by]: Side,
    [low, high]: readonly [number, number],
    finish: Coat,
    lift = 0.006,
  ): void {
    const length = Math.hypot(bz - az, by - ay) || 1
    const [nz, ny] = [(-(by - ay) / length) * lift, ((bz - az) / length) * lift]
    this.face(
      [
        [-low, ay + ny, az + nz],
        [low, ay + ny, az + nz],
        [high, by + ny, bz + nz],
        [-high, by + ny, bz + nz],
      ],
      finish,
      [0, ny / lift, nz / lift],
    )
  }

  /** A wheel with a tyre, a rim and a dark arch behind it. */
  carWheel(x: number, [z, y]: Side, radius: number, wide: number, rim: Coat): void {
    this.rolling([z, y], radius, () => {
      this.turned(
        [x, y, z],
        [
          [-wide / 2, radius * 0.62],
          [-wide / 2, radius * 0.94],
          [-wide * 0.36, radius],
          [wide * 0.36, radius],
          [wide / 2, radius * 0.94],
          [wide / 2, radius * 0.62],
        ],
        TYRE,
        20,
      )
      if (x === 0) return
      const s = Math.sign(x)
      // The tyre is closed at both ends, so the whole rim has to lie in front of it.
      const face = x + (s * wide) / 2
      this.turned(
        [face - s * 0.03, y, z],
        [
          [0, radius * 0.6],
          [s * 0.046, radius * 0.6],
          [s * 0.036, radius * 0.45],
          [s * 0.036, radius * 0.2],
          [s * 0.055, radius * 0.16],
        ],
        rim,
        16,
      )
      if (!this.fine) return
      // Holes in the rim, so you can see it turn.
      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * Math.PI * 2
        const [cy, cz] = [Math.sin(angle) * radius * 0.42, Math.cos(angle) * radius * 0.42]
        const size = radius * 0.085
        this.face(
          Array.from({ length: 6 }, (_, k): Point => {
            const a = (k / 6) * Math.PI * 2
            return [face + s * 0.01, y + cy + Math.sin(a) * size, z + cz + Math.cos(a) * size]
          }),
          RUBBER,
          [s, 0, 0],
        )
      }
    })
  }

  /** The dark hole around a wheel. */
  arch(hull: Hull, [z, y]: Side, radius: number): void {
    const sides = this.fine ? 18 : 8
    const points = Array.from({ length: sides + 1 }, (_, i): Side => {
      const angle = (i / sides) * Math.PI
      return [z + Math.cos(angle) * radius, y + Math.sin(angle) * radius]
    })
    const [low, first, last] = [y - radius * 0.35, points[0] ?? [z, y], points.at(-1) ?? [z, y]]
    this.side(hull, [[z, low], [first[0], low], ...points, [last[0], low]], RUBBER, 0.004)
  }
}

export const RUBBER: Coat = { colour: '#161514', gloss: 0.05 }
export const TYRE: Coat = { colour: '#1d1c1b', gloss: 0.08 }
export const GLASS: Coat = { colour: '#12171a', gloss: 0.93 }
export const CHROME: Coat = { colour: '#c4c8cb', gloss: 1 }
export const STEEL: Coat = { colour: '#8f9294', gloss: 0.5 }
export const BLACK: Coat = { colour: '#1a1a1a', gloss: 0.35 }
export const PAINTED: Coat = { colour: '#ffffff', gloss: 0.55, dye: DYE.paint }
export const SECOND: Coat = { colour: '#ffffff', gloss: 0.5, dye: DYE.second }
export const HEADLIGHT: Coat = { colour: '#f4efe0', gloss: 0.8, lamp: 1 }
export const BRAKE_LIGHT: Coat = { colour: '#a3120d', gloss: 0.6, lamp: 2 }
export const AMBER: Coat = { colour: '#e08a1e', gloss: 0.6 }
export const PLATE: Coat = { colour: '#e6e3da', gloss: 0.2 }
