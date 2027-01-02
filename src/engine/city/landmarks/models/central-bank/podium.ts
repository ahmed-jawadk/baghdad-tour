import { CENTRAL_BANK_LETTERS } from '@/content/shop-signs.ts'
import type { BoxWriter } from '@/engine/city/build/box-writer.ts'
import { at } from '@/shared/outline.ts'
import { Facade } from '../../kit/facade.ts'
import { rectangle } from '../../kit/outlines.ts'
import type { Local, Shaper } from '../../kit/shaper.ts'
import { addShell, type Curved } from '../../kit/shell.ts'
import { polished, smooth, type Stuff } from '../../kit/stuff.ts'
import { extentOf } from '../../model.ts'
import { mix, rising } from './plan.ts'

const WALL_COLOUR = '#d6ccb8'
const WALL = smooth(WALL_COLOUR)
const BAND = smooth('#cabfa9')
const WHITE = smooth('#ddd4c2')
const JOINT = smooth('#a2977f')
const GRASS = smooth('#66773d')
const GAP = smooth('#8f8573')
const DARK = polished('#22323b')
const STEP = smooth('#c9c0b0')

type Spot = readonly [right: number, front: number]

/** Heights in metres. The map says 15 m for the highest part, and the rest is read from the architects' pictures. */
const UP = { lip: 5.6, ledge: 6.1, back: 11, river: 12.6 } as const
/** The roof from its edge to its middle line, as shares of the way: white paths between strips of grass. */
const ROOF: readonly { readonly to: number; readonly stuff: Stuff }[] = [
  { to: 0.1, stuff: WHITE },
  { to: 0.3, stuff: GRASS },
  { to: 0.38, stuff: WHITE },
  { to: 0.56, stuff: GRASS },
  { to: 1, stuff: WHITE },
]
/** The large skylight between the tower and the river, in metres, and its white beams. */
const SKYLIGHT = { front: 27, wide: 9.5, long: 22, beams: 15 } as const
const AROUND = 120
/** Dark lines in the walls. Shares of the way around the house, and of the way to its middle line. */
const JOINTS = { count: 76, lean: 0.35, wide: 0.0002, out: 0.0016 } as const

/** The low house below the tower: two leaning white walls on top of each other, and a garden on its curved roof. */
export function addPodium(
  model: Shaper,
  near: Shaper,
  ring: readonly number[],
  tower: Spot,
  signs: BoxWriter,
): void {
  const { back, front, wide, deep } = extentOf(ring)
  const edge = evenly(ring, AROUND)
  const spot = (along: number): Spot => {
    const place = (((along % 1) + 1) % 1) * AROUND
    const [i, rest] = [Math.floor(place), place % 1]
    const [a, b] = [edge[i % AROUND], edge[(i + 1) % AROUND]] as [Spot, Spot]
    return [mix(a[0], b[0], rest), mix(a[1], b[1], rest)]
  }
  /** The middle line of the house, towards which everything on the roof becomes narrower. */
  const spine = ([, y]: Spot): Spot => [
    0,
    Math.min(front - wide * 0.5, Math.max(back + wide * 0.5, y)),
  ]
  const inwards = (place: Spot, share: number): Spot => {
    const [x, y] = spine(place)
    return [mix(place[0], x, share), mix(place[1], y, share)]
  }
  const top = ([, y]: Spot): number => mix(UP.back, UP.river, rising(0.2, 1, (y - back) / deep))
  const wall = (low: Level, high: Level, stuff: Stuff): void => {
    const surface: Curved = (along, across) => {
      const place = spot(along)
      const [x, y] = inwards(place, mix(low.inside, high.inside, across))
      return [x, y, mix(low.up ?? top(place), high.up ?? top(place), across)]
    }
    addShell(model, surface, { pieces: [AROUND, 1], stuff, left: true })
  }
  wall({ inside: 0.022, up: -0.5 }, { inside: 0, up: UP.lip }, WALL)
  wall({ inside: 0, up: UP.lip }, { inside: 0.045, up: UP.ledge }, GAP)
  wall({ inside: 0.045, up: UP.ledge }, { inside: 0.004 }, BAND)

  // The joints between the large panels. They lean a little, as in the photos.
  for (let i = 0; i < JOINTS.count; i++)
    for (const [low, high] of [
      [
        { inside: 0.02, up: 0 },
        { inside: -0.001, up: UP.lip },
      ],
      [{ inside: 0.044, up: UP.ledge }, { inside: 0.002 }],
    ] as readonly (readonly [Level, Level])[]) {
      const corner = (level: Level, along: number): Local => {
        const place = spot(along)
        const [x, y] = inwards(place, level.inside - JOINTS.out)
        return [x, y, level.up ?? top(place)]
      }
      const [foot, head] = [i / JOINTS.count, (i + JOINTS.lean) / JOINTS.count]
      near.face(
        [
          corner(low, foot),
          corner(low, foot + JOINTS.wide),
          corner(high, head + JOINTS.wide),
          corner(high, head),
        ],
        JOINT,
      )
    }

  let from = 0.004
  for (const { to, stuff } of ROOF) {
    const start = from
    const surface: Curved = (along, across) => {
      const place = spot(along)
      const share = mix(start, to, across)
      const [x, y] = inwards(place, share)
      return [x, y, roofAt([x, y], top(place), share, tower)]
    }
    addShell(model, surface, { pieces: [AROUND, to === 1 ? 6 : 2], stuff, left: true })
    from = to
  }
  addSkylight(model, top([0, SKYLIGHT.front]))
  addEntrance(model, ring, signs)
}

interface Level {
  /** Share of the way to the middle line. */
  readonly inside: number
  /** Without it, the height of the roof. */
  readonly up?: number
}

/** The roof rises softly towards the tower, which grows out of it, and around the skylight. */
function roofAt([x, y]: Spot, edge: number, share: number, tower: Spot): number {
  const near = Math.hypot(x - tower[0], y - tower[1])
  const skirt = (1 - rising(13, 27, near)) * 3.4
  const light = Math.hypot(x / SKYLIGHT.wide, (y - SKYLIGHT.front) / SKYLIGHT.long)
  const rim = (1 - rising(1.05, 2, light)) * 1.9
  return edge + Math.max(skirt, rim) * rising(0.1, 0.5, share)
}

/** Dark glass below white beams that run across it. */
function addSkylight(model: Shaper, roof: number): void {
  const { front, wide, long, beams } = SKYLIGHT
  const up = roof + 2.02
  const oval = Array.from({ length: 36 }, (_, i) => {
    const angle = (i / 36) * Math.PI * 2
    return [Math.cos(angle) * wide, front - Math.sin(angle) * long]
  }).flat()
  model.plate([oval], up, DARK)
  for (let i = 1; i < beams; i++) {
    const share = (i / beams) * 2 - 1
    const half = Math.sqrt(1 - share * share) * wide
    model.box([0, front + share * long, up - 0.1], [half * 2 + 0.6, 0.75, 0.55], WHITE)
  }
}

/** The side that looks at the river, and the one at شارع كرادة داخل where a photo shows the name on the wall. */
function addEntrance(model: Shaper, ring: readonly number[], signs: BoxWriter): void {
  const river = sideTowards(model, ring, 1)
  const street = sideTowards(model, ring, -1)
  const sign = { up: 2.3, out: 0.1, picture: CENTRAL_BANK_LETTERS, board: WALL_COLOUR }
  const wide = 15
  river.sign(signs, { ...sign, along: river.length * 0.3, wide, writing: '#8a7440' })
  street.sign(signs, { ...sign, along: street.length * 0.62, wide, writing: '#5d5546' })

  // Steps and a dark hall behind them. Simple on purpose: this is a guarded house.
  const door = { middle: river.length * 0.74, wide: 11, top: 5 }
  const [left, right] = [door.middle - door.wide / 2, door.middle + door.wide / 2]
  river.raised([rectangle(left, 1.2, right, door.top)], -1, 0.12, DARK)
  for (const along of [left - 0.35, right + 0.35])
    river.box(along, -0.1, -0.6, [0.7, 1.5, door.top + 0.1], WHITE)
  river.box(door.middle, door.top, -0.6, [door.wide + 1.4, 1.5, 0.6], WHITE)
  const steps = 6
  for (let i = 0; i < steps; i++)
    river.box(door.middle, 0, 0, [door.wide, 0.5 * (steps - i), 0.2 * (i + 1)], STEP)
}

/** The longest wall that looks to the front (1) or to the back (-1). */
function sideTowards(model: Shaper, ring: readonly number[], way: 1 | -1): Facade {
  let best: Facade | null = null
  for (let i = 0; i < ring.length; i += 2) {
    const wall = new Facade(
      model,
      [at(ring, i), at(ring, i + 1)],
      [at(ring, i + 2), at(ring, i + 3)],
    )
    const out = wall.place(0, 0, 1)[1] - wall.place(0, 0, 0)[1]
    if (out * way > 0.8 && wall.length > (best?.length ?? 0)) best = wall
  }
  if (!best) throw new Error('The bank has no wall on that side')
  return best
}

/** The same outline with corners at equal distances, so that a soft surface can follow it. */
function evenly(ring: readonly number[], count: number): Spot[] {
  const sides = Array.from({ length: ring.length / 2 }, (_, i) => {
    const [ax, ay, bx, by] = [0, 1, 2, 3].map((k) => at(ring, i * 2 + k)) as [
      number,
      number,
      number,
      number,
    ]
    return { ax, ay, bx, by, long: Math.hypot(bx - ax, by - ay) }
  })
  const around = sides.reduce((sum, { long }) => sum + long, 0)
  let [side, passed] = [0, 0]
  return Array.from({ length: count }, (_, i) => {
    const way = (i / count) * around
    while (side + 1 < sides.length && passed + (sides[side]?.long ?? 0) < way) {
      passed += sides[side]?.long ?? 0
      side++
    }
    const { ax, ay, bx, by, long } = sides[side] ?? { ax: 0, ay: 0, bx: 0, by: 0, long: 1 }
    const share = Math.min(1, (way - passed) / long)
    return [mix(ax, bx, share), mix(ay, by, share)]
  })
}
