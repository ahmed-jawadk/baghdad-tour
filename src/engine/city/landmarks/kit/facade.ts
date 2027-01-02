import type { BoxWriter } from '@/engine/city/build/box-writer.ts'
import { rgb } from '@/engine/city/build/mesh-writer.ts'
import { triangulate } from '@/engine/city/build/polygon.ts'
import { SIGN } from '@/config/facade.ts'
import { at } from '@/shared/outline.ts'
import type { Outline } from './outlines.ts'
import type { Local, Shaper } from './shaper.ts'
import type { Stuff } from './stuff.ts'

export interface Sign {
  /** The middle of the sign along the wall, its lower edge, and how far it stands out. */
  readonly along: number
  readonly up: number
  readonly out: number
  readonly wide: number
  /** Its number on the sign sheet. */
  readonly picture: number
  readonly board: string
  readonly writing: string
}

/** A hole in a wall, and what you see in it. */
export interface Opening {
  readonly shape: Outline
  /** Metres from the wall back to what fills the opening. */
  readonly deep: number
  /** The sides of the opening. */
  readonly side: Stuff
  /** What fills it: a door, glass, tiles or a dark room. Null leaves a passage. */
  readonly back: Stuff | null
}

/** One straight wall of a model, with simple directions of its own: metres along it, up, and out of it. */
export class Facade {
  readonly length: number
  private readonly shaper: Shaper
  private readonly from: readonly [number, number]
  private readonly way: readonly [number, number]

  /** Seen from outside, the wall runs from left to right. */
  constructor(
    shaper: Shaper,
    from: readonly [right: number, front: number],
    to: readonly [right: number, front: number],
  ) {
    this.shaper = shaper
    this.from = from
    this.length = Math.hypot(to[0] - from[0], to[1] - from[1])
    this.way = [(to[0] - from[0]) / this.length, (to[1] - from[1]) / this.length]
  }

  place(along: number, up: number, out: number): Local {
    const [wx, wy] = this.way
    // Out is a quarter turn to the right of the way along the wall, seen from above.
    return [this.from[0] + wx * along - wy * out, this.from[1] + wy * along + wx * out, up]
  }

  /** The other side of this wall, `deep` metres behind it. Seen from there, it runs from left to right too. */
  behind(deep: number): Facade {
    const [from, to] = [this.place(this.length, 0, -deep), this.place(0, 0, -deep)]
    return new Facade(this.shaper, [from[0], from[1]], [to[0], to[1]])
  }

  /** The same wall, but writing into another mesh, for its fine parts. */
  on(shaper: Shaper): Facade {
    const [from, to] = [this.place(0, 0, 0), this.place(this.length, 0, 0)]
    return new Facade(shaper, [from[0], from[1]], [to[0], to[1]])
  }

  private get out(): Local {
    return [-this.way[1], this.way[0], 0]
  }

  /** A flat wall with openings. The outline may have any shape, such as a gable or steps. */
  wall(outline: Outline, openings: readonly Opening[], stuff: Stuff, out = 0): void {
    this.sheet([outline, ...openings.map(({ shape }) => shape)], stuff, out)
    for (const { shape, deep, side, back } of openings) {
      this.edge(shape, out - deep, out, side, true)
      if (back) this.sheet([shape], back, out - deep)
    }
  }

  /** A flat shape in front of or behind the wall. Outlines after the first are holes. */
  sheet(outlines: readonly Outline[], stuff: Stuff, out: number): void {
    const { points, index } = triangulate(outlines)
    const top = points.reduce((most, v, i) => (i % 2 ? Math.max(most, v) : most), -Infinity)
    const placed: number[] = []
    for (let i = 0; i < points.length; i += 2) {
      const [along, up] = [at(points, i), at(points, i + 1)]
      placed.push(this.shaper.corner(this.place(along, up, out), this.out, stuff, along, up, top))
    }
    for (let i = 0; i < index.length; i += 3)
      this.shaper.triangle(
        placed[index[i] ?? 0] ?? 0,
        placed[index[i + 1] ?? 0] ?? 0,
        placed[index[i + 2] ?? 0] ?? 0,
      )
  }

  /** The narrow side of a shape between two depths. `inwards` is for the inside of an opening. */
  edge(shape: Outline, back: number, front: number, stuff: Stuff, inwards = false): void {
    for (let i = 0; i < shape.length; i += 2) {
      const [ax, ay, bx, by] = [at(shape, i), at(shape, i + 1), at(shape, i + 2), at(shape, i + 3)]
      if (Math.hypot(bx - ax, by - ay) < 0.004) continue
      const corners: Local[] = [
        this.place(ax, ay, back),
        this.place(bx, by, back),
        this.place(bx, by, front),
        this.place(ax, ay, front),
      ]
      this.shaper.face(inwards ? corners.reverse() : corners, stuff)
    }
  }

  /** An upright strip between two places, each given as metres along the wall and out of it: a piece of a round rib. */
  strip(
    [fromAlong, fromOut]: readonly [number, number],
    [toAlong, toOut]: readonly [number, number],
    foot: number,
    top: number,
    stuff: Stuff,
  ): void {
    this.shaper.face(
      [
        this.place(fromAlong, foot, fromOut),
        this.place(toAlong, foot, toOut),
        this.place(toAlong, top, toOut),
        this.place(fromAlong, top, fromOut),
      ],
      stuff,
    )
  }

  /** A raised shape: a moulding around an arch, a frame or a cornice. The second outline is its hole. */
  raised(outlines: readonly Outline[], back: number, front: number, stuff: Stuff): void {
    this.sheet(outlines, stuff, front)
    outlines.forEach((shape, i) => this.edge(shape, back, front, stuff, i > 0))
  }

  /**
   * A box on the wall. `along` is its middle, `up` its lower edge and `out` its back. `free` is for a box that stands
   * alone, so that people can see its back too.
   */
  box(
    along: number,
    up: number,
    out: number,
    [wide, deep, high]: readonly [number, number, number],
    stuff: Stuff,
    free = false,
  ): void {
    const corner = (p: number, q: number, h: number): Local =>
      this.place(along + (p * wide) / 2, up + h * high, out + q * deep)
    const faces: Local[][] = [
      [corner(-1, 1, 0), corner(1, 1, 0), corner(1, 1, 1), corner(-1, 1, 1)],
      [corner(1, 1, 0), corner(1, 0, 0), corner(1, 0, 1), corner(1, 1, 1)],
      [corner(-1, 0, 0), corner(-1, 1, 0), corner(-1, 1, 1), corner(-1, 0, 1)],
      [corner(-1, 1, 1), corner(1, 1, 1), corner(1, 0, 1), corner(-1, 0, 1)],
      [corner(-1, 0, 0), corner(1, 0, 0), corner(1, 1, 0), corner(-1, 1, 0)],
    ]
    if (free) faces.push([corner(1, 0, 0), corner(-1, 0, 0), corner(-1, 0, 1), corner(1, 0, 1)])
    faces.forEach((face) => this.shaper.face(face, stuff))
  }

  /** A painted sign. */
  sign(signs: BoxWriter, { along, up, out, wide, picture, board, writing }: Sign): void {
    const [x, y] = this.shaper.world(this.place(along, 0, out))
    const [ax, ay] = this.shaper.world(this.place(0, 0, out))
    const [bx, by] = this.shaper.world(this.place(this.length, 0, out))
    signs.add({
      ...{ x, y, bottom: up, length: wide, depth: 0.08, height: wide / SIGN.shape },
      ...{ turn: Math.atan2(by - ay, bx - ax), colour: rgb(board), accent: rgb(writing) },
      ...{ finish: 'sign', picture },
    })
  }

  /** Something round on the wall, with its axis pointing out of it: a clock or a rosette. */
  disc(along: number, up: number, radius: number, back: number, front: number, stuff: Stuff): void {
    const sides = 28
    const shape = Array.from({ length: sides }, (_, i) => {
      const angle = (i / sides) * Math.PI * 2
      return [along + Math.cos(angle) * radius, up + Math.sin(angle) * radius]
    }).flat()
    this.raised([shape], back, front, stuff)
  }
}

/** The walls around an outline, each one as its own facade. */
export function facadesOf(shaper: Shaper, ring: Outline): Facade[] {
  return Array.from({ length: ring.length / 2 }, (_, i) => i * 2).flatMap((i) => {
    const [ax, ay, bx, by] = [at(ring, i), at(ring, i + 1), at(ring, i + 2), at(ring, i + 3)]
    return Math.hypot(bx - ax, by - ay) < 0.05 ? [] : [new Facade(shaper, [ax, ay], [bx, by])]
  })
}
