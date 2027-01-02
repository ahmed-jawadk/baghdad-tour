import { at, inset, reversed, turn } from '@/shared/outline.ts'
import type { Coordinates } from '@/shared/tile.ts'
import { addFlag } from '../kit/flag.ts'
import { addGardenLamp } from '../kit/garden-lamp.ts'
import { Shaper } from '../kit/shaper.ts'
import { polished, smooth, stone, tiles } from '../kit/stuff.ts'
import { addFan, addJet } from '../kit/water-jets.ts'
import { outlineOf, roundOf, type ModelBuilder } from '../model.ts'

const RIM = stone('#d9d2c2', 0.6)
const LID = smooth('#e9e4d8')
const INSIDE = tiles('plain', '#5fa9bd', 0.4)
const WATER = polished('#4f94a5')
const BENCH = smooth('#e4dfd3')
const RAIL = smooth('#8a7f6c')
const DECK = smooth('#cdbfa4')

/** The pool stands a little above the square. */
const POOL = { foot: -0.2, top: 0.5, water: 0.34, rim: 0.5 } as const
/** Metres between two jets along the edge of the water, and how high they rise in turns. */
const JETS = { aside: 1.7, every: 4.4, high: [6.2, 3.4] } as const

/** Metres east and north of the middle of the square. Read from the map and the pictures of 2020. */
const LAMPS = [
  ...[
    [-20, 27],
    [-11, 15],
    [-3, 3],
    [4, -8],
    [9.5, -17],
  ],
  ...[
    [-31, -1],
    [-24, -12],
    [-17, -27],
    [13, 30],
    [18, 15],
    [30, 6],
  ],
] as const
const FLAGS = [
  [-26, 32],
  [-6, 14],
  [13, -14],
] as const
const FLAG = { high: 11, long: 3, turn: 0.5 } as const
const FANS = [
  { east: 9, north: -33.4, way: 0.1 },
  { east: -24, north: 11.5, way: -0.95 },
  { east: 4.5, north: 14, way: -1 },
] as const

/** ساحة الفردوس: two bands of water that meet, for دجلة and الفرات. The palms come from landmarks.json. */
export const buildFirdos: ModelBuilder = (site, { main, lattice, signs }) => {
  const model = new Shaper(main, site.x, site.y, 0)
  const pool = outlineOf(site, 1)
  const own = model.localRing(pool)
  // Front points down on paper, so an outline runs the other way round here, and moves inwards with a minus.
  const inner = inset(own, -POOL.rim)
  model.prism([own], POOL.foot, POOL.top, RIM)
  model.prism([reversed(inner)], POOL.water - 0.1, POOL.top, INSIDE)
  model.plate([own, reversed(inner)], POOL.top, LID)
  model.plate([inner], POOL.water, WATER)

  const spray = model.into(lattice)
  alongEdge(inset(own, -JETS.aside), JETS.every).forEach(([right, front], i) =>
    addJet(spray, [right, front, POOL.water], JETS.high[i % 2] ?? 3),
  )
  for (const { east, north, way } of FANS)
    addFan(spray, [east, -north, POOL.water], { high: 6.5, wide: 7, count: 13, turn: way })
  LAMPS.forEach(([east = 0, north = 0]) => addGardenLamp(model, [east, -north]))
  for (const [east, north] of FLAGS) addFlag(model, signs, [east, -north], FLAG)
  addBenches(model)
  addFootbridge(model)
  return [
    { ring: pool, foot: -0.5, top: 0.75 },
    ...FLAGS.map(([east, north]) => roundOf(model, [east, -north], 0.2, -0.5, FLAG.high)),
  ]
}

/** Places on a closed line, all about `every` metres apart. */
function alongEdge(ring: Coordinates, every: number): [number, number][] {
  const places: [number, number][] = []
  const way = turn(ring) > 0 ? ring : reversed(ring)
  let rest = every / 2
  for (let i = 0; i < way.length; i += 2) {
    const [ax, ay, bx, by] = [at(way, i), at(way, i + 1), at(way, i + 2), at(way, i + 3)]
    const long = Math.hypot(bx - ax, by - ay)
    for (; rest < long; rest += every)
      places.push([ax + ((bx - ax) * rest) / long, ay + ((by - ay) * rest) / long])
    rest -= long
  }
  return places
}

/** White blocks to sit on, around the round place where both rivers meet. */
function addBenches(model: Shaper): void {
  const [east, north] = [10.6, -16.3]
  const radius = 11.2
  for (let i = 0; i < 10; i++) {
    const angle = 0.5 + (i / 10) * Math.PI * 2
    const bench = model.at(
      east + Math.cos(angle) * radius,
      -north - Math.sin(angle) * radius,
      angle + Math.PI / 2,
    )
    bench.box([0, 0, 0], [1.9, 0.55, 0.45], BENCH)
  }
}

/** The small bridge over the water in the south. It rises a little in the middle. */
function addFootbridge(model: Shaper): void {
  // Its outline is on the map: 9.5 m long, from the round place to the kerb.
  const bridge = model.at(21.4, 30.6, (57 * Math.PI) / 180)
  const heights = [0.12, 0.6, 0.85, 0.85, 0.6, 0.12]
  const pace = 10.4 / (heights.length - 1)
  heights.slice(1).forEach((to, i) => {
    const from = heights[i] ?? to
    const [l, r] = [-5.2 + i * pace, -5.2 + (i + 1) * pace]
    bridge.face(
      [
        [l, 1.1, from],
        [r, 1.1, to],
        [r, -1.1, to],
        [l, -1.1, from],
      ],
      DECK,
    )
    for (const side of [-1, 1]) {
      const y = side * 1.1
      const face = [
        [l, y, from - 0.3],
        [r, y, to - 0.3],
        [r, y, to],
        [l, y, from],
      ] as const
      bridge.face(side > 0 ? face : [...face].reverse(), RIM)
      bridge.rod([l, y, from + 0.95], [r, y, to + 0.95], 0.035, RAIL, 5)
      bridge.rod([l, y, from], [l, y, from + 0.95], 0.03, RAIL, 5)
    }
  })
}
