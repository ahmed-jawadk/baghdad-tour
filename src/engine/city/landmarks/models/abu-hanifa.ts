import { turn } from '@/shared/outline.ts'
import { facadesOf, type Facade } from '../kit/facade.ts'
import { arch, rectangle, type Arch } from '../kit/outlines.ts'
import {
  addArchFrame,
  addDome,
  addFinial,
  addHoneycomb,
  addParapet,
  addStages,
  archedOpening,
  DARK_ROOM,
  GOLD,
} from '../kit/parts.ts'
import { Shaper } from '../kit/shaper.ts'
import { brick, carved, dial, smooth, tiles } from '../kit/stuff.ts'
import { outlineOf, roundOf, standOn, type ModelBuilder } from '../model.ts'

const BRICK = brick('#cfb283', 0.3)
const EDGE = brick('#dac194', 0.66)
const PATTERN = carved('#cbae7e', 0.7)
const PALE = smooth('#d3c19b')
const ROOF = smooth('#c8bba1')
const BLUE = '#2a8a9a'
const NAVY = tiles('plain', '#24407e', 1)
const FLOWERS = tiles('flowers', BLUE, 0.9)
const BORDER = tiles('border', BLUE, 0.8)
const VINES = tiles('vines', BLUE, 1.2)

const UP = { wall: 9.6, balcony: 20.5 } as const

/** جامع الإمام الأعظم أبي حنيفة in الأعظمية. Seen from outside only. */
export const buildAbuHanifa: ModelBuilder = (site, { main, near }) => {
  const ring = outlineOf(site)
  const model = standOn(ring, [0.3, -1], main)
  const own = model.localRing(ring)
  model.plate([own], UP.wall - 0.6, ROOF)
  for (const wall of facadesOf(model, own)) addWall(wall)
  // Two wide low domes and two narrow high ones. Which is which follows from their widths in a photo of 1960.
  const domes = site.rounds.map((r) => ({ ...r, place: model.local(r.x, r.y) }))
  for (const { place, radius } of domes)
    if (radius > 6) addWideDome(model, place, radius)
    else addHighDome(model, place, radius)
  // The minaret is not on the map. In the photos it stands beside the western high dome.
  const [west] = domes.filter(({ radius }) => radius <= 6).sort((a, b) => a.x - b.x)
  const [mx, my] = west ? [west.x - 11.5, west.y - 1.5] : [site.x, site.y]
  const minaret = model.local(mx, my)
  addMinaret(model, model.into(near), minaret)
  return [
    { ring, foot: -0.5, top: UP.wall },
    ...domes.map(({ place, radius }) => roundOf(model, place, radius, UP.wall, UP.wall + 10)),
    roundOf(model, minaret, 2, UP.wall, 34),
  ]
}

/** Brick arches with tiles above them, and a blue band along the top, as in the photo of the garden side. */
function addWall(wall: Facade): void {
  const { length } = wall
  const { wall: top } = UP
  const bays = Math.max(1, Math.round(length / 5.2))
  const wide = length / bays
  const arches = Array.from({ length: length > 3.5 ? bays : 0 }, (_, i): Arch => ({
    ...{ middle: (i + 0.5) * wide, width: wide * 0.62, foot: 0.3, spring: 3.9, top: 6 },
  }))
  wall.wall(
    rectangle(0, -0.4, length, top),
    arches.map((shape) => archedOpening(shape, 0.7, EDGE, DARK_ROOM)),
    BRICK,
  )
  for (const shape of arches) {
    addArchFrame(wall, shape, 0.3, 0.14, PATTERN)
    wall.box(shape.middle - wide / 2, 0, 0, [0.7, 0.24, top - 2.2], PATTERN)
  }
  wall.raised([rectangle(0, top - 2.6, length, top - 1.75)], 0, 0.1, FLOWERS)
  wall.raised([rectangle(0, top - 1.7, length, top - 0.8)], 0, 0.16, NAVY)
  addParapet(wall, top - 0.75, 0.9, EDGE)
}

function addWideDome(
  model: Shaper,
  [right, front]: readonly [number, number],
  radius: number,
): void {
  const foot = UP.wall - 0.6
  model.turned(
    [right, front, foot],
    [
      [0, radius + 0.2],
      [1.9, radius + 0.1],
    ],
    28,
    BRICK,
  )
  model.turned(
    [right, front, foot + 1.9],
    [
      [0, radius + 0.25],
      [0.35, radius + 0.25],
    ],
    28,
    EDGE,
  )
  addDome(model, [right, front, foot + 2.25], {
    ...{ radius: radius + 0.1, high: radius * 0.72, stuff: PALE, sides: 44 },
    ...{ belly: 0.98, shoulder: 0.74, finial: 2 },
  })
  // Low ribs run up to the top.
  for (let i = 0; i < 24; i++) {
    const rib = model.at(right, front, (i / 24) * Math.PI * 2)
    const points = [0, 0.3, 0.6, 0.85].map((t): readonly [number, number] => [
      (radius + 0.14) * Math.cos(t * 1.35),
      radius * 0.72 * Math.sin(t * 1.35) * 1.02 + foot + 2.25,
    ])
    points.slice(1).forEach(([out, up], k) => {
      const [before, low] = points[k] ?? [0, 0]
      rib.rod([before, 0, low], [out, 0, up], 0.09, EDGE, 4)
    })
  }
}

function addHighDome(
  model: Shaper,
  [right, front]: readonly [number, number],
  radius: number,
): void {
  const foot = UP.wall - 0.6
  model.turned(
    [right, front, foot],
    [
      [0, radius],
      [4.6, radius],
    ],
    32,
    FLOWERS,
  )
  model.turned(
    [right, front, foot + 4.6],
    [
      [0, radius + 0.14],
      [0.8, radius + 0.14],
    ],
    32,
    BORDER,
    {
      motifs: 38,
    },
  )
  addDome(model, [right, front, foot + 5.4], {
    ...{ radius: radius + 0.08, high: radius * 1.55, stuff: VINES, motifs: 26, sides: 40 },
    ...{ belly: 1.05, shoulder: 0.56, finial: 2.2 },
  })
}

function addMinaret(model: Shaper, near: Shaper, [right, front]: readonly [number, number]): void {
  const { wall, balcony } = UP
  const at = addStages(
    model,
    [right, front, wall - 1],
    [
      { high: 1.6, foot: 2.1, stuff: EDGE },
      { high: balcony - wall - 2.8, foot: 1.75, head: 1.62, stuff: PATTERN },
      { high: 0.6, foot: 1.72, stuff: BORDER },
    ],
    22,
  )
  addHoneycomb(
    near,
    [right, front, at],
    { from: 1.62, to: 2.5, high: 1.8, rows: 3, around: 14 },
    EDGE,
    FLOWERS,
  )
  model.turned(
    [right, front, at],
    [
      [0, 1.5],
      [1.8, 2.4],
    ],
    20,
    BRICK,
  )
  const top = addStages(
    model,
    [right, front, at + 1.8],
    [
      { high: 1.1, foot: 2.52, stuff: BORDER },
      { high: 5.2, foot: 1.25, head: 1.18, stuff: PATTERN },
      { high: 0.5, foot: 1.4, stuff: BORDER },
    ],
    20,
  )
  // A golden cap with a round belly.
  model.turned(
    [right, front, top],
    [
      [0, 1.2],
      [0.6, 1.42],
      [1.3, 1.2],
      [2.1, 0.6],
      [2.7, 0],
    ],
    20,
    GOLD,
  )
  addFinial(model, [right, front, top + 2.65], 1.7)
}

/** ساعة الأعظمية: a round tower of patterned brick with four clocks. The map gives its height, 34 m. */
export const buildAdhamiyaClock: ModelBuilder = (site, { main }) => {
  const ring = outlineOf(site)
  const model = new Shaper(main, site.x, site.y, 0)
  const radius = Math.sqrt(turn(ring) / (2 * Math.PI))
  const [high, crown] = [34, 30.6]
  model.turned(
    [0, 0, -0.4],
    [
      [0, radius + 0.5],
      [1.4, radius + 0.5],
    ],
    24,
    EDGE,
  )
  model.turned(
    [0, 0, 1],
    [
      [0, radius],
      [crown - 1, radius - 0.12],
    ],
    32,
    carved('#cdb07f', 1.15),
  )
  for (const up of [9, 17.5, crown - 0.4])
    model.turned(
      [0, 0, up],
      [
        [0, radius + 0.12],
        [0.4, radius + 0.12],
      ],
      32,
      EDGE,
    )
  model.turned(
    [0, 0, crown],
    [
      [0, radius - 0.1],
      [0.7, radius + 0.35],
      [high - crown, radius + 0.35],
    ],
    32,
    BRICK,
  )
  model.turned(
    [0, 0, high],
    [
      [0, radius + 0.35],
      [0.001, 0.02],
    ],
    32,
    ROOF,
  )
  for (let i = 0; i < 4; i++) {
    const [wall] = facadesOf(model.at(0, 0, (i * Math.PI) / 2 + 0.35), [
      ...[-1.5, radius + 0.02, 1.5, radius + 0.02],
      ...[1.5, 0, -1.5, 0],
    ])
    wall?.disc(1.5, 26.8, 1.45, -0.6, 0.12, EDGE)
    wall?.disc(1.5, 26.8, 1.25, -0.5, 0.16, dial(1.5, 26.8, 1.25))
    wall?.raised(
      [arch({ middle: 1.5, width: 0.9, foot: 31.6, spring: 32.6, top: 33.1 })],
      -0.5,
      0.4,
      DARK_ROOM,
    )
  }
  return [roundOf(model, [0, 0], radius + 0.4, -0.5, high)]
}
