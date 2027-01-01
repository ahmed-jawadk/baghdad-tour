import type { Ring } from '@/engine/city/build/lathe.ts'
import type { Corner, MeshWriter, Rgb } from '@/engine/city/build/mesh-writer.ts'
import { triangulate } from '@/engine/city/build/polygon.ts'
import { at } from '@/shared/outline.ts'
import type { Skin } from '@/shared/statue.ts'
import type { Coordinates } from '@/shared/tile.ts'
import type { Outline } from './outlines.ts'
import type { Stuff } from './stuff.ts'

/** Metres to the right, to the front and up, seen from the middle of the model. */
export type Local = readonly [right: number, front: number, up: number]

const minus = (a: Local, b: Local): Local => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const cross = (a: Local, b: Local): Local => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
const unit = ([x, y, z]: Local): Local => {
  const length = Math.hypot(x, y, z) || 1
  return [x / length, y / length, z / length]
}

export interface TurnedOptions {
  /** Where the part begins and how far it goes around, in radians. Without it, a full circle. */
  readonly from?: number
  readonly sweep?: number
  /** One motif of a pattern becomes narrower towards the tip, as on a real dome. The number of motifs around it. */
  readonly motifs?: number
  /** Flat sides with sharp edges, for a tower with eight corners. */
  readonly facets?: boolean
}

/**
 * Builds the parts of a model in its own simple directions: right, front and up. A model faces the way that `turn`
 * says, and everything below it can forget about the map.
 */
export class Shaper {
  private readonly mesh: MeshWriter
  readonly x: number
  readonly y: number
  /** The direction of "right", in radians anticlockwise from east. "Front" is a quarter turn clockwise from it. */
  readonly turn: number
  private readonly c: number
  private readonly s: number

  constructor(mesh: MeshWriter, x: number, y: number, turn: number) {
    this.mesh = mesh
    this.x = x
    this.y = y
    this.turn = turn
    this.c = Math.cos(turn)
    this.s = Math.sin(turn)
  }

  /** The same place and direction, but writing into another mesh. */
  into(mesh: MeshWriter): Shaper {
    return new Shaper(mesh, this.x, this.y, this.turn)
  }

  /** A model inside the model, for example one of four equal minarets. `turn` is added to the present direction. */
  at(right: number, front: number, turn = 0): Shaper {
    const [x, y] = this.world([right, front, 0])
    return new Shaper(this.mesh, x, y, this.turn + turn)
  }

  world([right, front, up]: Local): Corner {
    return [this.x + right * this.c + front * this.s, this.y + right * this.s - front * this.c, up]
  }

  /** Where a world position is, seen from this model. */
  local(x: number, y: number): [right: number, front: number] {
    const [dx, dy] = [x - this.x, y - this.y]
    return [dx * this.c + dy * this.s, dx * this.s - dy * this.c]
  }

  /** An outline of the map in the directions of this model, anticlockwise when seen from above. */
  localRing(ring: Coordinates): number[] {
    return Array.from({ length: ring.length / 2 }, (_, i) =>
      this.local(at(ring, i * 2), at(ring, i * 2 + 1)),
    ).flat()
  }

  /** The way back: an outline of this model on the map. */
  worldRing(ring: Outline): number[] {
    return Array.from({ length: ring.length / 2 }, (_, i) => {
      const [x, y] = this.world([at(ring, i * 2), at(ring, i * 2 + 1), 0])
      return [x, y]
    }).flat()
  }

  corner(place: Local, normal: Local, stuff: Stuff, along: number, up: number, height: number) {
    const [nx, ny, nz] = normal
    return this.mesh.corner(
      this.world(place),
      [nx * this.c + ny * this.s, nx * this.s - ny * this.c, nz],
      stuff.colour,
      stuff.surface,
      stuff.detail(along, up, height),
    )
  }

  triangle(a: number, b: number, c: number): void {
    this.mesh.triangle(a, b, c)
  }

  /** A flat piece with three or more corners, anticlockwise when you look at its front. */
  face(corners: readonly Local[], stuff: Stuff, height = corners[2]?.[2] ?? 0): void {
    const [a, b, c] = corners
    if (!a || !b || !c) return
    // Right and front are swapped compared to the map, so the front of a face is the other way round here.
    const normal = unit(cross(minus(c, a), minus(b, a)))
    const right = unit(minus(b, a))
    const flat = Math.abs(normal[2]) > 0.7
    const placed = corners.map((corner) => {
      const [dx, dy, dz] = minus(corner, a)
      const along = flat ? corner[0] : dx * right[0] + dy * right[1] + dz * right[2]
      return this.corner(corner, normal, stuff, along, flat ? corner[1] : corner[2], height)
    })
    for (let i = 1; i + 1 < placed.length; i++)
      this.triangle(placed[0] ?? 0, placed[i] ?? 0, placed[i + 1] ?? 0)
  }

  /** A box that stands on `up`. `top` makes its upper end smaller or larger, for towers and corbels. */
  box(
    [right, front, up]: Local,
    [wide, deep, high]: Local,
    stuff: Stuff,
    { top = [1, 1] as readonly [number, number], lid = stuff, floor = false } = {},
  ): void {
    const ring = (sx: number, sy: number, z: number): Local[] =>
      (
        [
          [-1, 1],
          [1, 1],
          [1, -1],
          [-1, -1],
        ] as const
      ).map(([p, q]) => [right + (p * wide * sx) / 2, front + (q * deep * sy) / 2, z])
    const [low, high4] = [ring(1, 1, up), ring(top[0], top[1], up + high)]
    for (let i = 0; i < 4; i++) {
      const next = (i + 1) % 4
      this.face([low[i], low[next], high4[next], high4[i]] as Local[], stuff)
    }
    this.face(high4, lid)
    if (floor) this.face([...low].reverse(), stuff)
  }

  /** A building with any outline: its walls, and a flat roof when `lid` is given. Rings after the first are holes. */
  prism(
    rings: readonly Outline[],
    foot: number,
    top: number,
    stuff: Stuff,
    lid: Stuff | null = null,
  ): void {
    for (const ring of rings)
      for (let i = 0; i < ring.length; i += 2) {
        const [ax, ay, bx, by] = [at(ring, i), at(ring, i + 1), at(ring, i + 2), at(ring, i + 3)]
        if (Math.hypot(bx - ax, by - ay) < 0.02) continue
        this.face(
          [
            [ax, ay, foot],
            [bx, by, foot],
            [bx, by, top],
            [ax, ay, top],
          ],
          stuff,
        )
      }
    if (lid) this.plate(rings, top, lid)
  }

  /** A flat floor or roof with any outline. A ceiling is seen from below. */
  plate(rings: readonly Outline[], up: number, stuff: Stuff, ceiling = false): void {
    const { points, index } = triangulate(rings)
    const placed: number[] = []
    for (let i = 0; i < points.length; i += 2) {
      const [right, front] = [at(points, i), at(points, i + 1)]
      placed.push(
        this.corner([right, front, up], [0, 0, ceiling ? -1 : 1], stuff, right, front, up),
      )
    }
    for (let i = 0; i < index.length; i += 3)
      // `triangulate` turns the other way, because front points down on its paper.
      this.triangle(
        placed[index[i] ?? 0] ?? 0,
        placed[index[i + (ceiling ? 1 : 2)] ?? 0] ?? 0,
        placed[index[i + (ceiling ? 2 : 1)] ?? 0] ?? 0,
      )
  }

  /** Something round from its outline: a dome, a column or a minaret. */
  turned(
    [right, front, up]: Local,
    outline: readonly Ring[],
    sides: number,
    stuff: Stuff,
    { from = 0, sweep = Math.PI * 2, motifs, facets = false }: TurnedOptions = {},
  ): void {
    const widest = Math.max(...outline.map(([, radius]) => radius))
    const highest = up + (outline.at(-1)?.[0] ?? 0)
    // Metres along the outline, so that a pattern is not stretched where a dome is almost flat.
    const ways = [0]
    outline.forEach(([height, radius], i) => {
      const before = outline[i - 1]
      if (before) ways.push((ways.at(-1) ?? 0) + Math.hypot(height - before[0], radius - before[1]))
    })
    const place = (ring: number, angle: number): Local => {
      const [height, radius] = outline[ring] ?? [0, 0]
      return [right + Math.cos(angle) * radius, front - Math.sin(angle) * radius, up + height]
    }
    const slant = (ring: number): [rise: number, narrower: number] => {
      const [low, thick] = outline[ring - 1] ?? outline[ring] ?? [0, 0]
      const [high, thin] = outline[ring + 1] ?? outline[ring] ?? [0, 0]
      const length = Math.hypot(high - low, thick - thin) || 1
      return [(high - low) / length, (thick - thin) / length]
    }
    const put = (ring: number, side: number, facing: number): number => {
      const angle = from + (side / sides) * sweep
      const [rise, narrower] = slant(ring)
      const along = motifs ? (side / sides) * motifs : (side / sides) * sweep * widest
      return this.corner(
        place(ring, angle),
        [Math.cos(facing) * rise, -Math.sin(facing) * rise, narrower],
        stuff,
        along,
        motifs ? (ways[ring] ?? 0) : up + (outline[ring]?.[0] ?? 0),
        highest,
      )
    }
    const middle = (side: number): number => from + ((side + 0.5) / sides) * sweep
    if (facets) {
      for (let ring = 1; ring < outline.length; ring++)
        for (let side = 0; side < sides; side++) {
          const facing = middle(side)
          const [a, b, c, d] = [
            put(ring - 1, side, facing),
            put(ring - 1, side + 1, facing),
            put(ring, side + 1, facing),
            put(ring, side, facing),
          ] as const
          this.triangle(a, b, c)
          this.triangle(a, c, d)
        }
      return
    }
    let last: number[] = []
    outline.forEach((_, ring) => {
      const now = Array.from({ length: sides + 1 }, (__, side) =>
        put(ring, side, from + (side / sides) * sweep),
      )
      for (let side = 0; side < sides && last.length > 0; side++) {
        const [a, b, c, d] = [last[side], last[side + 1], now[side + 1], now[side]] as [
          number,
          number,
          number,
          number,
        ]
        this.triangle(a, b, c)
        this.triangle(a, c, d)
      }
      last = now
    })
  }

  /** A straight bar between two points: an iron rod, a cable or a spike. */
  rod(from: Local, to: Local, radius: number, stuff: Stuff, sides = 5, thin = radius): void {
    const way = unit(minus(to, from))
    const side = unit(cross(way, Math.abs(way[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]))
    const over = cross(way, side)
    const length = Math.hypot(...minus(to, from))
    const ring = (end: Local, thick: number, along: number): number[] =>
      Array.from({ length: sides }, (_, i) => {
        const angle = (i / sides) * Math.PI * 2
        const [p, q] = [Math.cos(angle), Math.sin(angle)]
        const out: Local = [
          side[0] * p + over[0] * q,
          side[1] * p + over[1] * q,
          side[2] * p + over[2] * q,
        ]
        const place: Local = [
          end[0] + out[0] * thick,
          end[1] + out[1] * thick,
          end[2] + out[2] * thick,
        ]
        return this.corner(place, out, stuff, along, end[2], to[2])
      })
    const [low, high] = [ring(from, radius, 0), ring(to, thin, length)]
    for (let i = 0; i < sides; i++) {
      const next = (i + 1) % sides
      const [a, b, c, d] = [low[i], low[next], high[next], high[i]] as [
        number,
        number,
        number,
        number,
      ]
      this.triangle(a, c, b)
      this.triangle(a, d, c)
    }
  }

  /** A sculpture. Its own directions are right, up and towards the viewer, who stands in front of the model. */
  sculpture(
    { position, normal, index, hollow }: Skin,
    [right, front, up]: Local,
    stuff: Stuff,
  ): void {
    const { colour, cut } = stuff
    const placed: number[] = []
    for (let i = 0; i < position.length; i += 3) {
      const [x, y, z] = [position[i] ?? 0, position[i + 1] ?? 0, position[i + 2] ?? 0]
      const [nx, ny, nz] = [normal[i] ?? 0, normal[i + 1] ?? 0, normal[i + 2] ?? 0]
      const deep = hollow?.[i / 3] ?? 0
      const shade = Math.min(1, Math.max(0, deep * 2.6 - 0.35))
      const own: Stuff = {
        ...stuff,
        colour: cut
          ? (colour.map((v, k) => v + ((cut[k] ?? v) - v) * shade) as unknown as Rgb)
          : colour,
        detail: (along, height, top) => {
          const [a, b, c, d] = stuff.detail(along, height, top)
          return stuff.surface === 'bronze' ? [a, b, deep, d] : [a, b, c, d]
        },
      }
      placed.push(this.corner([right + x, front + z, up + y], [nx, nz, ny], own, x, y, up + y))
    }
    for (let i = 0; i < index.length; i += 3)
      this.triangle(
        placed[index[i] ?? 0] ?? 0,
        placed[index[i + 1] ?? 0] ?? 0,
        placed[index[i + 2] ?? 0] ?? 0,
      )
  }
}
