import { Facade } from '../kit/facade.ts'
import { addGable, type Gable } from '../kit/gable.ts'
import { addHall, block } from '../kit/hall.ts'
import { rectangle, type Arch } from '../kit/outlines.ts'
import { addArchFrame, addDrum, archedOpening, DARK_GLASS, DARK_ROOM } from '../kit/parts.ts'
import type { Local, Shaper } from '../kit/shaper.ts'
import { smooth } from '../kit/stuff.ts'
import { blockOf, outlineOf, roundOf, standOn, type ModelBuilder } from '../model.ts'

const WALL = smooth('#f0e8d3')
const GREY = smooth('#939b9f')
const ROOF = smooth('#ece2c8')
const CONE = smooth('#e6d09a')
const BALL = smooth('#7d705c')
const IRON = smooth('#3b3c3e')
const PORCH_SHADE = smooth('#5c564d')
const FLOOR = smooth('#cfc6b2')

/**
 * Metres in the directions of the church: x to the right, y to the front. The outlines are on the map, and so are the
 * heights of the roofs. Both towers are measured in the photo of 2014, with those roofs as the scale.
 */
const NAVE = { half: 5.6, back: -9.5, front: 17.6 } as const
const ARMS = { half: 11.2, back: -2.5, front: 11 } as const
const PORCH = { half: 5.5, front: 26.4 } as const
const UP = {
  base: 3,
  aisle: [9.4, 11.9],
  roof: [12.5, 14],
  crossing: [16.5, 18],
  porch: [10.5, 13.1],
} as const

interface Tower {
  readonly y: number
  readonly radius: number
  readonly foot: number
  readonly eaves: number
  readonly tip: number
}
/** The one above the crossing is higher, so both seem equal from the street. */
const TOWERS: readonly Tower[] = [
  { y: 4.3, radius: 3.5, foot: UP.crossing[0], eaves: 23.9, tip: 29 },
  { y: 22.1, radius: 3.65, foot: UP.porch[0], eaves: 18.9, tip: 23.6 },
]

/** كنيسة كريكور المنور: two towers with eight sides, one behind the other. */
export const buildArmenianChurch: ModelBuilder = (site, { main }) => {
  const body = outlineOf(site)
  const model = standOn(body, [-0.83, -0.55], main)
  const ground = model.localRing(outlineOf(site, 1))
  for (const wall of addHall(model, ground, {
    ...{ high: UP.base, wall: WALL, edge: GREY, roof: FLOOR },
    openings: (wall) => (wall.length > 9 && wall.length < 13 ? [archOf(wall, 3.6, 2.5)] : []),
  }))
    if (wall.length > 20) addWindows(wall, 0.7, 1.9, 4)
  addAisles(model)
  addApse(model)

  const plain = { wall: WALL, roof: ROOF, trim: GREY } as const
  const nave: Gable = {
    ...{ wide: [-NAVE.half, NAVE.half], deep: [NAVE.back, NAVE.front], foot: UP.base },
    ...{ eaves: UP.roof[0], ridge: UP.roof[1] },
    ...plain,
  }
  addGable(model, nave)
  const middle = (ARMS.back + ARMS.front) / 2
  const arms = model.at(0, middle, Math.PI / 2)
  const deep = (ARMS.front - ARMS.back) / 2
  addGable(arms, { ...nave, wide: [-deep, deep], deep: [-ARMS.half, ARMS.half] })
  for (const side of [-1, 1]) addArmWindow(arms, side * ARMS.half)
  // The crossing stands out above both roofs, with four gables of its own.
  const top = { ...nave, foot: UP.roof[0], eaves: UP.crossing[0], ridge: UP.crossing[1] }
  addGable(model, { ...top, deep: [ARMS.back, ARMS.front] })
  addGable(arms, { ...top, wide: [-deep, deep], deep: [-NAVE.half, NAVE.half] })

  addPorch(model)
  for (const tower of TOWERS) addTower(model, tower)
  return [
    { ring: outlineOf(site, 1), foot: -0.5, top: UP.base },
    { ring: body, foot: UP.base, top: UP.aisle[0] },
    blockOf(model, [-NAVE.half, NAVE.back, NAVE.half, NAVE.front], UP.aisle[0], UP.roof[1]),
    blockOf(model, [-ARMS.half, ARMS.back, ARMS.half, ARMS.front], UP.aisle[0], UP.roof[1]),
    blockOf(model, [-PORCH.half, NAVE.front, PORCH.half, PORCH.front], UP.base, UP.porch[1]),
    ...TOWERS.map(({ y, radius, foot, tip }) => roundOf(model, [0, y], radius, foot, tip)),
  ]
}

const archOf = ({ length }: Facade, width: number, top: number) =>
  archedOpening(
    { middle: length / 2, width, foot: -0.3, spring: top - width * 0.4, top, style: 'round' },
    ...([0.7, WALL, DARK_ROOM] as const),
  )

/** Slim windows with a round top, on a wall that is already there. */
function addWindows(wall: Facade, foot: number, high: number, every: number): void {
  const count = Math.floor(wall.length / every)
  for (let i = 0; i < count; i++) {
    const shape: Arch = {
      ...{ middle: ((i + 0.5) / count) * wall.length, width: 0.75, foot },
      ...{ spring: foot + high - 0.38, top: foot + high, style: 'round' },
    }
    wall.raised(
      [rectangle(shape.middle - 0.45, foot - 0.14, shape.middle + 0.45, foot)],
      0,
      0.1,
      GREY,
    )
    addArchFrame(wall, shape, 0.13, 0.08, GREY)
    wall.box(shape.middle, foot, 0.01, [shape.width, 0.02, high - 0.38], DARK_GLASS)
  }
}

/** Four low corners between the arms of the cross, each with a roof that leans against the nave. */
function addAisles(model: Shaper): void {
  const [low, high] = UP.aisle
  for (const side of [-1, 1])
    for (const [back, front] of [
      [NAVE.back, ARMS.back],
      [ARMS.front, 16.3],
    ] as const) {
      const [inner, outer] = [side * NAVE.half, side * ARMS.half]
      const ring = block(Math.min(inner, outer), back, Math.max(inner, outer), front)
      const walls = addHall(model, ring, {
        ...{ foot: UP.base, high: low, wall: WALL, edge: GREY, roof: ROOF },
      })
      for (const wall of walls) if (wall.length > 4) addWindows(wall, 5.2, 2.6, 3)
      const slope: Local[] = [
        [outer, back, low + 0.2],
        [outer, front, low + 0.2],
        [inner, front, high],
        [inner, back, high],
      ]
      model.face(side < 0 ? slope : slope.reverse(), ROOF)
      for (const [place, way] of [
        [front, 1],
        [back, -1],
      ] as const) {
        const gable: Local[] = [
          [outer, place, low],
          [inner, place, low],
          [inner, place, high],
          [outer, place, low + 0.2],
        ]
        model.face(side * way < 0 ? gable : gable.reverse(), WALL)
      }
    }
}

/** The round end behind the altar. */
function addApse(model: Shaper): void {
  const half = { from: 0, sweep: Math.PI } as const
  model.turned(
    [0, NAVE.back, UP.base],
    [
      [0, 3.35],
      [6, 3.35],
      [6, 3.55],
      [6.3, 3.55],
    ],
    14,
    WALL,
    half,
  )
  model.turned(
    [0, NAVE.back, UP.base + 6.3],
    [
      [0, 3.5],
      [1.5, 2.4],
      [2.4, 0.02],
    ],
    14,
    ROOF,
    half,
  )
}

/** The large window in the gable of each arm. */
function addArmWindow(arms: Shaper, place: number): void {
  const look = Math.sign(place)
  for (const aside of [-1.5, 0, 1.5]) {
    const high = aside ? 3.4 : 4.4
    arms.box([aside, place + look * 0.02, 6], [0.9, 0.1, high], DARK_GLASS)
    for (const edge of [-0.55, 0.55])
      arms.box([aside + edge, place + look * 0.06, 5.9], [0.16, 0.2, high + 0.25], GREY)
    arms.box([aside, place + look * 0.06, 6 + high], [1.26, 0.2, 0.2], GREY)
  }
}

/** A deep arch below its own gable carries the front tower. */
function addPorch(model: Shaper): void {
  const { half, front } = PORCH
  const [eaves, ridge] = UP.porch
  addGable(model, {
    ...{ wide: [-half, half], deep: [NAVE.front, front], foot: 8.6, eaves, ridge },
    ...{ wall: WALL, roof: ROOF, trim: GREY },
  })
  const arch: Arch = {
    ...{ middle: half, width: 5.4, foot: 4.2, spring: 8.2, top: 10.9, style: 'round', steps: 10 },
  }
  model.prism([block(-half, NAVE.front, half, front)], UP.base, 8.6, WALL)
  // The room behind the arch is painted on the wall, and its frame stands out far enough to throw a shadow.
  addDeepArch(new Facade(model, [-half, front], [half, front]), arch)
}

function addDeepArch(wall: Facade, shape: Arch): void {
  const inside = archedOpening(shape, 0, WALL, null).shape
  wall.sheet([inside], PORCH_SHADE, 0.04)
  wall.box(shape.middle, shape.foot, 0.05, [2.3, 0.02, 3.4], DARK_ROOM)
  wall.box(shape.middle, shape.foot + 3.4, 0.05, [2.7, 0.1, 0.22], WALL)
  addArchFrame(wall, shape, 0.5, 0.5, GREY)
  wall.raised(
    [rectangle(shape.middle - 3.3, shape.foot - 0.45, shape.middle + 3.3, shape.foot)],
    0,
    0.6,
    GREY,
  )
  for (const side of [-1, 1])
    wall.box(shape.middle + side * 3.45, shape.spring - 0.4, 0, [0.9, 0.56, 0.4], GREY)
}

function addTower(model: Shaper, { y, radius, foot, eaves, tip }: Tower): void {
  const inner = radius * Math.cos(Math.PI / 8)
  // A square block leads from the roof to the eight sides.
  model.box([0, y, foot], [radius * 2, radius * 2, 2.1], WALL)
  const window: Omit<Arch, 'middle'> = {
    ...{ width: 0.72, foot: eaves - 4.4, spring: eaves - 2.1, top: eaves - 1.74, style: 'round' },
  }
  addDrum(model, [0, y], inner, 8, (side) => {
    const shape = { ...window, middle: side.length / 2 }
    side.wall(
      rectangle(0, foot + 1.9, side.length, eaves),
      [archedOpening(shape, 0.28, WALL, DARK_GLASS)],
      WALL,
    )
    addArchFrame(side, shape, 0.26, 0.12, GREY)
    // The line runs from arch to arch around the tower.
    const edge = shape.middle - shape.width / 2 - 0.26
    for (const from of [0, shape.middle * 2 - edge])
      side.raised(
        [rectangle(from, window.spring - 0.16, from + edge, window.spring + 0.1)],
        0,
        0.12,
        GREY,
      )
    for (const up of [0.8, 1.6])
      side.box(shape.middle, window.foot + up, -0.24, [shape.width, 0.05, 0.06], GREY)
  })
  const turned = { facets: true, from: Math.PI / 8 } as const
  model.turned(
    [0, y, eaves - 0.1],
    [
      [0, radius],
      [0.15, radius + 0.42],
      [0.85, radius + 0.42],
      [0.86, radius],
    ],
    8,
    GREY,
    turned,
  )
  const cone = eaves + 0.7
  model.turned(
    [0, y, cone],
    [
      [0, radius + 0.3],
      [tip - cone, 0.06],
    ],
    8,
    CONE,
    turned,
  )
  addCross(model, [0, y, tip - 0.1])
}

/** A ball, and a cross of thin iron with open ends. */
function addCross(model: Shaper, [right, front, up]: Local): void {
  model.turned(
    [right, front, up],
    [
      [0, 0.1],
      [0.14, 0.33],
      [0.36, 0.42],
      [0.58, 0.33],
      [0.74, 0.02],
    ],
    12,
    BALL,
  )
  const foot = up + 0.7
  for (const aside of [-0.09, 0.09]) {
    model.rod([right + aside, front, foot], [right + aside, front, foot + 1.75], 0.025, IRON, 4)
    const level = foot + 1.1 + aside
    model.rod([right - 0.56, front, level], [right + 0.56, front, level], 0.025, IRON, 4)
  }
}
