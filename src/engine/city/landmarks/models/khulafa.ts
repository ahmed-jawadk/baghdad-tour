import { Facade, facadesOf } from '../kit/facade.ts'
import { arch, rectangle, type Arch } from '../kit/outlines.ts'
import {
  addArchFrame,
  addDome,
  addDrum,
  addFinial,
  addHoneycomb,
  addParapet,
  addStages,
  archedOpening,
  DARK_GLASS,
  DARK_ROOM,
} from '../kit/parts.ts'
import { Shaper, type Local } from '../kit/shaper.ts'
import { brick, carved, smooth, woven } from '../kit/stuff.ts'
import { blockOf, outlineOf, roundOf, standOn, type ModelBuilder } from '../model.ts'

const OLD = brick('#c2a87b', 0.15)
const OLD_EDGE = brick('#cfb88c', 0.55)
const PATTERN = carved('#bca273', 0.85)
const NEW = brick('#b99a6c', 0.45)
const NEW_EDGE = brick('#c6a87a', 0.75)
const RELIEF = carved('#b0915f', 0.5)
/** The pale frames around the openings of the 1960s. */
const FRAME = smooth('#d9cdb6')
const CONCRETE = smooth('#b5a88f')
/** Inside the niches of the honeycomb. */
const SHADE = brick('#94805c', 0.2)
const ROOF = smooth('#b7a585')

/** Heights of the minaret, read from a photo and scaled to 34 m. Sources give 34 and 35 m. */
const TOWER = { comb: 1.3, band: 4.1, base: 5.8, shaft: 18.6, rim: 27.2, top: 31.3 } as const
/** The hall hangs over its ground floor. Read from the same photo. */
const HALL = { ground: 5.4, band: 6.9, wall: 11.6, ring: 13.3, dome: 18.4 } as const
const GALLERY = { high: 8.4, roof: 0.8 } as const
/**
 * The gate on شارع الجمهورية is not on the map. Its place follows from two photos, in which it stands beside the
 * minaret. We moved it back until it is clear of the street on the map.
 */
const GATE = {
  ...{ x: -1038.2, y: 1231.2 },
  /** Parallel to the street, and facing it. */
  turn: Math.atan2(-0.705, 0.709),
  ...{ wide: 6.8, deep: 4, high: 12.5 },
} as const

/** منارة سوق الغزل, the oldest tower on the skyline of Rusafa, and the mosque of the 1960s beside it. */
export const buildKhulafa: ModelBuilder = (site, { main, near }) => {
  const outline = outlineOf(site)
  const hall = standOn(outline, [-1, -1], main)
  const own = hall.localRing(outline)
  addHall(hall, own)
  const dome = site.rounds.find((r) => !r.tower)
  if (!dome) throw new Error('The dome of Al-Khulafa is not on the map')
  const at = hall.local(dome.x, dome.y)
  addDrum(hall, at, dome.radius, 22, (side) => {
    const shape: Arch = {
      ...{ middle: side.length / 2, width: 1.5, foot: HALL.wall + 0.1, spring: HALL.wall + 0.7 },
      ...{ top: HALL.wall + 1.45 },
    }
    side.wall(
      rectangle(0, HALL.wall, side.length, HALL.ring),
      [archedOpening(shape, 0.5, FRAME, DARK_ROOM)],
      NEW,
    )
    addArchFrame(side, shape, 0.16, 0.1, FRAME)
  })
  addDome(hall, [at[0], at[1], HALL.ring], {
    ...{ radius: dome.radius + 0.35, high: HALL.dome - HALL.ring, stuff: carved('#b5976a', 0.6) },
    ...{ belly: 1, shoulder: 0.72, sides: 48, finial: 1.5 },
  })

  const gallery = outlineOf(site, 1)
  addGallery(new Shaper(main, hall.x, hall.y, hall.turn), gallery)

  const tower = site.rounds.find((r) => r.tower)
  if (!tower) throw new Error('The minaret of Al-Khulafa is not on the map')
  const place = hall.local(tower.x, tower.y)
  addTower(hall, hall.into(near), place)
  const gate = new Shaper(main, GATE.x, GATE.y, GATE.turn)
  addGate(gate)
  return [
    { ring: outline, foot: -0.5, top: HALL.wall },
    roundOf(hall, at, dome.radius, HALL.wall, HALL.dome),
    { ring: gallery, foot: -0.5, top: GALLERY.high },
    blockOf(gate, [-GATE.wide / 2, -GATE.deep, GATE.wide / 2, 0], -0.5, GATE.high),
    roundOf(hall, place, 4.2, -0.5, TOWER.base),
    roundOf(hall, place, 3.1, TOWER.base, TOWER.top),
  ]
}

/** A dark ground floor with upright fins, and above it a closed wall of brick that stands out over it. */
function addHall(hall: Shaper, own: readonly number[]): void {
  const { ground, band, wall: top } = HALL
  const back = own.map((v) => v * 0.86)
  hall.prism([back], -0.4, ground, NEW)
  for (const wall of facadesOf(hall, back)) {
    wall.sheet([rectangle(0.5, 0.2, wall.length - 0.5, ground - 0.6)], DARK_GLASS, 0.04)
    const fins = Math.max(2, Math.round(wall.length / 1.5))
    for (let i = 0; i <= fins; i++)
      wall.box((i / fins) * wall.length, 0, 0, [0.22, 0.75, ground], NEW_EDGE)
  }
  // The underside of the upper floor, and its walls.
  for (const wall of facadesOf(hall, own)) {
    const { length } = wall
    const [p, q] = [wall.place(0, ground, 0), wall.place(length, ground, 0)]
    hall.face([p, [p[0] * 0.8, p[1] * 0.8, ground], [q[0] * 0.8, q[1] * 0.8, ground], q], CONCRETE)
    wall.wall(rectangle(0, ground, length, top), [], brick('#b99a6c', 0.62))
    wall.raised([rectangle(0, ground, length, ground + 0.25)], -0.2, 0.14, CONCRETE)
    wall.raised([rectangle(0, ground + 0.35, length, band)], -0.1, 0.06, RELIEF)
    wall.raised([rectangle(0, top - 0.6, length, top - 0.25)], -0.1, 0.1, PATTERN)
    addParapet(wall, top - 0.25, 0.35, NEW_EDGE, 0.2)
  }
  hall.plate([own], top - 0.05, ROOF)
}

/** The hall beside the dome: slender pointed arches with pale frames, below a roof that stands out. */
function addGallery(model: Shaper, ring: readonly number[]): void {
  const { high, roof } = GALLERY
  const own = model.localRing(ring)
  model.plate([own], high, ROOF)
  for (const wall of facadesOf(model, own)) {
    const { length } = wall
    const bays = Math.max(1, Math.round(length / 2.9))
    const wide = length / bays
    const arches = Array.from({ length: bays }, (_, i): Arch => ({
      ...{ middle: (i + 0.5) * wide, width: wide * 0.46, foot: 0.4, spring: 4.4, top: 5.6 },
    }))
    wall.wall(
      rectangle(0, -0.4, length, high),
      arches.map((shape) => archedOpening(shape, 0.6, FRAME, DARK_GLASS)),
      NEW,
    )
    for (const shape of arches) {
      addArchFrame(wall, shape, 0.1, 0.1, FRAME)
      const reach = wide / 2 - 0.3
      wall.raised(
        [rectangle(shape.middle - reach, 5.95, shape.middle + reach, 7.1)],
        0,
        0.05,
        RELIEF,
      )
      wall.box(shape.middle - wide / 2, 0, 0, [0.42, 0.2, high - 0.7], NEW_EDGE)
    }
    // The slab of the roof, with its dark underside.
    wall.raised([rectangle(-roof, high - 0.4, length + roof, high)], -0.2, roof, CONCRETE)
    const under = [
      wall.place(-roof, high - 0.4, roof),
      wall.place(0, high - 0.4, 0),
      wall.place(length, high - 0.4, 0),
      wall.place(length + roof, high - 0.4, roof),
    ]
    model.face(under, CONCRETE)
    const over = under.map(([right, front]): Local => [right, front, high]).reverse()
    model.face(over, ROOF)
  }
}

/** A thick portal of brick: one tall arch in another, and the door at the back of it. */
function addGate(model: Shaper): void {
  const { wide, deep, high } = GATE
  const half = wide / 2
  const outline = rectangle(0, -0.4, wide, high)
  const outer: Arch = { middle: half, width: 4.5, foot: -0.3, spring: 7, top: 9.9 }
  const door: Arch = { middle: half, width: 2.5, foot: -0.3, spring: 4.9, top: 6.5 }
  const front = new Facade(model, [-half, 0], [half, 0])
  const back = new Facade(model, [half, -deep], [-half, -deep])
  for (const face of [front, back]) {
    face.wall(outline, [archedOpening(outer, 1.3, NEW_EDGE, brick('#a98a5e', 0.3))], NEW)
    addArchFrame(face, outer, 0.35, 0.1, NEW_EDGE)
    face.sheet([arch(door)], DARK_ROOM, -1.27)
    face.raised([arch({ ...door, width: 3, top: 6.9 }), arch(door)], -1.3, -1.1, FRAME)
    face.sheet([rectangle(half - 1.1, 0, half + 1.1, 4.4)], smooth('#3a302a'), -1.2)
    // Two flat strips frame the arch, and a band of relief lies above it.
    for (const x of [0.35, wide - 0.35])
      face.raised([rectangle(x - 0.35, 0, x + 0.35, high)], 0, 0.14, NEW_EDGE)
    face.raised([rectangle(0.7, high - 1.3, wide - 0.7, high - 0.5)], 0, 0.08, RELIEF)
    face.raised([rectangle(0, high - 0.35, wide, high)], 0, 0.22, NEW_EDGE)
  }
  front.edge(outline, -deep, 0, NEW)
}

function addTower(model: Shaper, near: Shaper, [right, front]: readonly [number, number]): void {
  const { comb: low, band, base, shaft, rim, top } = TOWER
  // Twelve sides. The foot is narrow, and rows of carved niches lead outwards to a broad band of stars.
  const [narrow, broad] = [3.55, 4.32]
  model.turned(
    [right, front, -0.4],
    [
      [0, narrow],
      [low + 0.4, narrow],
      [band + 0.4, broad - 0.12],
    ],
    12,
    PATTERN,
    { facets: true },
  )
  addHoneycomb(
    near,
    [right, front, low],
    { from: narrow + 0.03, to: broad, high: band - low, rows: 4, around: 24 },
    OLD_EDGE,
    SHADE,
  )
  model.turned(
    [right, front, band],
    [
      [0, broad - 0.5],
      [0.001, broad + 0.1],
      [base - band - 0.2, broad + 0.1],
      [base - band, broad],
      [base - band + 0.001, 2.9],
    ],
    12,
    carved('#c6ad80', 0.8),
    { facets: true },
  )
  const end = addStages(
    model,
    [right, front, base],
    [
      { high: 0.9, foot: 3.25, head: 3.2, stuff: OLD_EDGE },
      { high: shaft - base - 2.6, foot: 3.12, head: 2.86, stuff: woven('#c2a87b', 0.62) },
      { high: 0.4, foot: 2.98, stuff: OLD_EDGE },
      { high: 0.9, foot: 2.86, stuff: PATTERN },
      { high: 0.4, foot: 2.98, stuff: OLD_EDGE },
    ],
    28,
  )
  // Its famous honeycomb: five rows of niches that lean outwards.
  const comb = { from: 2.9, to: 4.15, high: rim - 1.5 - end, rows: 5, around: 16 }
  addHoneycomb(near, [right, front, end], comb, OLD_EDGE, SHADE)
  model.turned(
    [right, front, end],
    [
      [0, 2.5],
      [comb.high, 3.5],
    ],
    24,
    OLD,
  )
  addStages(
    model,
    [right, front, rim - 1.5],
    [
      { high: 0.3, foot: 4.25, stuff: OLD_EDGE },
      { high: 1.2, foot: 4.12, stuff: PATTERN },
      { high: 0.25, foot: 4.22, stuff: OLD_EDGE },
    ],
    28,
  )
  model.turned(
    [right, front, rim],
    [
      [0, 1.78],
      [top - rim - 0.4, 1.72],
    ],
    20,
    PATTERN,
  )
  model.turned(
    [right, front, top - 0.45],
    [
      [0, 1.72],
      [0.05, 1.9],
      [0.4, 1.9],
      [0.45, 1.74],
    ],
    20,
    OLD_EDGE,
  )
  addDome(model, [right, front, top], {
    ...{ radius: 1.76, high: 2.1, stuff: OLD, sides: 20, belly: 1.03, shoulder: 0.6, finial: 0 },
  })
  addFinial(model, [right, front, top + 2.05], 0.9)
}
