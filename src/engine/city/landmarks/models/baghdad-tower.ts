import { rectangle, type Arch } from '../kit/outlines.ts'
import { addDrum, archedOpening, DARK_GLASS } from '../kit/parts.ts'
import { Shaper } from '../kit/shaper.ts'
import { polished, smooth } from '../kit/stuff.ts'
import { extentOf, outlineOf, roundOf, type ModelBuilder } from '../model.ts'

const CONCRETE = smooth('#dcd2bd')
const SHADE = smooth('#b9ae9a')
const GLASS = polished('#4d6f8e')
const DARK = smooth('#3a3d42')
const STEEL = smooth('#d9d5cd')
const RED = smooth('#a8584a')

/** 204 m in most sources, 205 m in Al Jazeera. The heights in between are read from two photos. */
const UP = {
  base: 9.5,
  rings: [92, 105.5, 118],
  head: 130,
  glass: 138,
  roof: 152,
  mast: 204,
} as const
const SHAFT = { foot: 5.1, top: 4 } as const

/** برج بغداد in المأمون: the highest point of the western skyline. */
export const buildBaghdadTower: ModelBuilder = (site, { main }) => {
  const ring = outlineOf(site)
  const model = new Shaper(main, site.x, site.y, 0)
  const radius = extentOf(model.localRing(ring)).wide / 2
  addBase(model, radius)
  addShaft(model)
  for (const up of UP.rings) addRing(model, up)
  addHead(model)
  addMast(model)
  return [
    { ring, foot: -0.5, top: 6 },
    roundOf(model, [0, 0], 9, 6, UP.base + 1),
    roundOf(model, [0, 0], SHAFT.foot, UP.base, UP.roof),
  ]
}

/** Twelve sides in two steps, with pointed windows of blue glass. */
function addBase(model: Shaper, radius: number): void {
  const step = (wide: number, foot: number, top: number, window: Omit<Arch, 'middle'>): void =>
    addDrum(model, [0, 0], wide, 12, (side) => {
      const shape = { ...window, middle: side.length / 2 }
      side.wall(
        rectangle(0, foot, side.length, top),
        [archedOpening(shape, 0.6, SHADE, GLASS)],
        CONCRETE,
      )
      side.raised([rectangle(0, top - 0.35, side.length, top)], 0, 0.3, CONCRETE)
    })
  step(radius - 1, -0.4, 4.6, { width: 4.6, foot: 0.6, spring: 2.2, top: 3.6 })
  model.turned(
    [0, 0, 4.6],
    [
      [0, radius - 1],
      [1.1, 10.6],
    ],
    12,
    CONCRETE,
    { facets: true },
  )
  step(10.4, 5.4, UP.base, { width: 2.6, foot: 6.3, spring: 7.4, top: 8.4 })
  model.turned(
    [0, 0, UP.base],
    [
      [0, 10.4],
      [0.8, 5.6],
    ],
    12,
    CONCRETE,
    { facets: true },
  )
}

function addShaft(model: Shaper): void {
  const { base, head } = UP
  model.turned(
    [0, 0, base],
    [
      [0, SHAFT.foot],
      [head - base, SHAFT.top],
    ],
    24,
    CONCRETE,
    {
      facets: true,
    },
  )
  // A dark strip of windows runs up along the stairs, on two sides.
  for (const turn of [0.4, 0.4 + Math.PI]) {
    const strip = model.at(0, 0, turn)
    const [low, high] = [SHAFT.foot + 0.06, SHAFT.top + 0.06]
    strip.face(
      [
        [-0.42, low, base + 1],
        [0.42, low, base + 1],
        [0.42, high, head],
        [-0.42, high, head],
      ],
      DARK,
    )
  }
}

/** A round balcony for antennas, with a rail. */
function addRing(model: Shaper, up: number): void {
  model.turned(
    [0, 0, up],
    [
      [0, 4.1],
      [1.6, 6.2],
      [2.1, 6.9],
      [2.9, 6.9],
      [2.9, 4],
    ],
    28,
    CONCRETE,
  )
  model.turned(
    [0, 0, up + 2.9],
    [
      [0, 6.8],
      [0.9, 6.8],
      [0.9, 6.7],
    ],
    28,
    SHADE,
  )
}

/** The head with its restaurant: a cone of concrete arches, two rows of blue glass and a low dome. */
function addHead(model: Shaper): void {
  const { head, glass, roof } = UP
  model.turned(
    [0, 0, head],
    [
      [0, 4.1],
      [2.2, 5.4],
      [5.4, 8.2],
    ],
    16,
    CONCRETE,
    { facets: true },
  )
  addDrum(model, [0, 0], 8.4, 16, (side) => {
    const shape: Arch = {
      ...{ middle: side.length / 2, width: side.length * 0.72 },
      ...{ foot: glass - 2.4, spring: glass - 1, top: glass },
    }
    side.wall(
      rectangle(0, glass - 2.8, side.length, glass + 0.5),
      [archedOpening(shape, 0.5, SHADE, DARK_GLASS)],
      CONCRETE,
    )
  })
  model.turned(
    [0, 0, glass + 0.5],
    [
      [0, 8.9],
      [3.4, 9.7],
      [7, 8.9],
      [9.4, 7.2],
    ],
    16,
    GLASS,
    { facets: true },
  )
  for (const up of [0.4, 3.7, 7.2])
    model.turned(
      [0, 0, glass + up],
      [
        [0, 9.15 + (up === 3.7 ? 0.7 : 0)],
        [0.35, 9.15 + (up === 3.7 ? 0.7 : 0)],
      ],
      16,
      CONCRETE,
      {
        facets: true,
      },
    )
  model.turned(
    [0, 0, glass + 9.9],
    [
      [0, 7.2],
      [1.6, 5.6],
      [roof - glass - 9.9, 2.2],
    ],
    16,
    SHADE,
  )
}

function addMast(model: Shaper): void {
  const { roof, mast } = UP
  model.turned(
    [0, 0, roof - 0.5],
    [
      [0, 1.5],
      [9, 1.2],
    ],
    10,
    STEEL,
  )
  model.turned(
    [0, 0, roof + 8.5],
    [
      [0, 2],
      [1.2, 2],
    ],
    12,
    SHADE,
  )
  const pieces = 5
  const high = (mast - roof - 9) / pieces
  for (let i = 0; i < pieces; i++) {
    const thick = 0.95 - i * 0.16
    model.turned(
      [0, 0, roof + 9 + i * high],
      [
        [0, thick],
        [high, thick - 0.1],
      ],
      8,
      i % 2 ? RED : STEEL,
    )
  }
}
