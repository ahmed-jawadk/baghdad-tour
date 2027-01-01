import { insideRing, distanceToLine } from '@/engine/world/geometry.ts'
import { seededRandom } from '@/shared/random.ts'
import { Facade, facadesOf } from './facade.ts'
import { domeRings, rectangle, type Outline } from './outlines.ts'
import { addParapet, archedOpening, DARK_ROOM } from './parts.ts'
import type { Shaper } from './shaper.ts'
import { brick, smooth, type Stuff } from './stuff.ts'
import { blockOf, type Solid } from '../model.ts'

const BRICKS: readonly Stuff[] = [
  brick('#bda07a', 0.25),
  brick('#c9ae86', 0.5),
  brick('#ad9270', 0.7),
]
const PLASTER: readonly Stuff[] = [smooth('#cdbd9f'), smooth('#bfae90'), smooth('#d6cbb5')]
const DOME = smooth('#c6b18d')

/**
 * Graves lie across the direction of prayer, 200 degrees from north in Baghdad. This is the direction of their long
 * side, in radians anticlockwise from east.
 */
const LYING = ((90 - 110) * Math.PI) / 180

/** Metres from the middle of one grave to the next, along and across. */
const SPACE = { along: 3.1, across: 2.1 } as const

export interface GraveField {
  /** The ground that they lie on, in the directions of the model. */
  readonly ring: Outline
  /** Walls and houses that they stay away from. */
  readonly around: readonly Outline[]
  /** Metres between a grave and the edge of its ground or a wall. */
  readonly gap: number
  /** The share of places with a grave, from 0 to 1. */
  readonly full: number
  readonly seed: number
}

/** Old graves as the photos show them: low vaults of brick, and plain blocks with a headstone. Without any writing. */
export function addGraves(
  shaper: Shaper,
  { ring, around, gap, full, seed }: GraveField,
): readonly Solid[] {
  const random = seededRandom(seed)
  const lying = LYING - shaper.turn
  const [c, s] = [Math.cos(lying), Math.sin(lying)]
  const sides = [0, 1].map((axis) => ring.filter((_, i) => i % 2 === axis))
  const [rights = [], fronts = []] = sides
  const middle = [
    (Math.min(...rights) + Math.max(...rights)) / 2,
    (Math.min(...fronts) + Math.max(...fronts)) / 2,
  ] as const
  const reach = Math.hypot(
    Math.max(...rights) - Math.min(...rights),
    Math.max(...fronts) - Math.min(...fronts),
  )
  const solids: Solid[] = []
  const count = Math.ceil(reach / 2 / SPACE.across)
  for (let row = -count; row <= count; row++)
    for (let place = -count; place <= count; place++) {
      // Always the same number of draws, so that a change of the walls doesn't move all other graves.
      const [there, slip, step, twist, kind] = [random(), random(), random(), random(), random()]
      const along = (place + (row % 2) / 2) * SPACE.along + (slip - 0.5) * 0.7
      const across = row * SPACE.across + (step - 0.5) * 0.4
      const [x, y] = [middle[0] + along * c + across * s, middle[1] - along * s + across * c]
      if (there > full || !insideRing(x, y, ring)) continue
      const away = Math.min(
        ...[ring, ...around].map((shape) => distanceToLine(x, y, [...shape, ...shape.slice(0, 2)])),
      )
      if (away < gap || around.some((shape) => insideRing(x, y, shape))) continue
      solids.push(addGrave(shaper.at(x, y, lying + (twist - 0.5) * 0.12), kind))
    }
  return solids
}

/** `kind` from 0 to 1 chooses its shape, its size and its colour. */
function addGrave(model: Shaper, kind: number): Solid {
  const pick = (list: readonly Stuff[]): Stuff =>
    list[Math.floor(kind * 97) % list.length] ?? list[0] ?? DOME
  const long = 1.9 + ((kind * 13) % 1) * 0.5
  const wide = 0.95
  const base = 0.3 + ((kind * 29) % 1) * 0.25
  const [stuff, plaster] = [pick(BRICKS), pick(PLASTER)]
  model.box([0, 0, -0.2], [long, wide, base + 0.2], stuff)
  if (kind < 0.62) {
    // A vault of brick over the whole length.
    const vault = kind < 0.4 ? stuff : plaster
    const half = wide / 2 - 0.06
    const high = 0.62
    const bow = Array.from({ length: 7 }, (_, i) => {
      const angle = (i / 6) * Math.PI
      return [Math.cos(angle) * half, base + Math.sin(angle) * high] as const
    })
    const end = long / 2 - 0.05
    for (let i = 1; i < bow.length; i++) {
      const [[a, low], [b, top]] = [bow[i - 1] ?? [0, 0], bow[i] ?? [0, 0]]
      model.face(
        [
          [-end, a, low],
          [end, a, low],
          [end, b, top],
          [-end, b, top],
        ],
        vault,
      )
    }
    for (const side of [1, -1]) {
      const wall = new Facade(model, [side * end, side * half], [side * end, -side * half])
      wall.sheet([bow.flatMap(([a, up]) => [half + a, up])], vault, 0)
    }
    return blockOf(model, [-long / 2, -wide / 2, long / 2, wide / 2], -0.3, base + high)
  }
  model.box([0, 0, base], [long * 0.82, wide * 0.66, 0.24], plaster)
  model.box([-long / 2 + 0.14, 0, base], [0.14, 0.5, 0.85], plaster, { top: [1, 0.7] })
  return blockOf(model, [-long / 2, -wide / 2, long / 2, wide / 2], -0.3, base + 0.5)
}

/** A small brick house over a family's graves, with a flat dome. `ring` is its outline on the map. */
export function addTombHouse(shaper: Shaper, ring: readonly number[], high = 2.9): Solid {
  const own = shaper.localRing(ring)
  const walls = facadesOf(shaper, own)
  const [stuff, edge] = [BRICKS[0] ?? DOME, BRICKS[1] ?? DOME]
  const [door] = [...walls].sort((a, b) => a.length - b.length)
  for (const wall of walls) {
    const middle = wall.length / 2
    const shape =
      wall === door
        ? { middle, width: 1.1, foot: 0, spring: 1.5, top: 2.1 }
        : { middle, width: 0.6, foot: 1.2, spring: 1.6, top: 1.95 }
    wall.wall(
      rectangle(0, -0.3, wall.length, high),
      [archedOpening(shape, 0.3, edge, DARK_ROOM)],
      stuff,
    )
    addParapet(wall, high - 0.15, 0.3, edge, 0.08)
  }
  shaper.plate([own], high, DOME)
  const count = own.length / 2
  const mean = (odd: number): number =>
    own.reduce((sum, v, i) => (i % 2 === odd ? sum + v : sum), 0) / count
  const radius = Math.min(...walls.map((wall) => wall.length)) * 0.42
  shaper.turned([mean(0), mean(1), high - 0.05], domeRings(radius, radius * 0.55), 18, DOME)
  return { ring, foot: -0.3, top: high }
}
