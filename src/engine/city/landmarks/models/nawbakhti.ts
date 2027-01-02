import { LATTICES } from '@/engine/city/build/lattices.ts'
import type { Facade, Opening } from '../kit/facade.ts'
import { addHall } from '../kit/hall.ts'
import { EDGE, IRON, ROOF } from '../kit/old-brick.ts'
import { domeRings, rectangle, type Arch } from '../kit/outlines.ts'
import { addArchFrame, addFinial, archedOpening } from '../kit/parts.ts'
import type { Shaper } from '../kit/shaper.ts'
import { brick, smooth, tiles, type Stuff } from '../kit/stuff.ts'
import { outlineOf, roundOf, standOn, type ModelBuilder } from '../model.ts'

const BRICK = brick('#c9aa70', 0.3)
const DOME = tiles('plain', '#379bbb', 0.8)
const TEAL = tiles('plain', '#2c8a86', 0.6)
/** White vines on dark blue stand in for the verses. We copy no writing. */
const VERSES = tiles('curls', '#2b3a8c', 0.8)
const FLOWERS = tiles('border', '#2b6f98', 1.2)
/** Dusty glass behind the wire. */
const GLASS = smooth('#6d6558')
const MESH: Stuff = {
  ...smooth('#3d3a35'),
  detail: (along, up) => [along, up, LATTICES.indexOf('diamonds'), 1],
}

/**
 * Measured in the photo of 2025. The dome, 10.8 m wide on the map, gives the scale, and the long wall of السوق العربي
 * gives the place of the camera. Right to about 10%.
 */
const UP = { wall: 11.1, teal: 12, verses: 12.9, dome: 14.2, tip: 21.5 } as const

/** مرقد الحسين بن روح النوبختي: a plain blue dome on two bands of tiles, above a square hall of yellow brick. */
export const buildNawbakhti: ModelBuilder = (site, { main, near, lattice }) => {
  const ring = outlineOf(site)
  // The photo shows the side that looks at شارع الخلفاء.
  const model = standOn(ring, [0.65, -0.76], main)
  const walls = addHall(model, model.localRing(ring), {
    ...{ high: UP.wall, wall: BRICK, edge: EDGE, roof: ROOF, openings },
  })
  for (const wall of walls) {
    for (const shape of archesOf(wall)) addArchFrame(wall, shape, 0.3, 0.08, EDGE)
    const [wide] = archesOf(wall)
    if (wide) wall.on(model.into(lattice)).sheet([rectangleAround(wide)], MESH, -0.12)
    wall.on(model.into(near)).raised([rectangle(0, 9.5, wall.length, 9.65)], 0, 0.06, EDGE)
  }

  const [dome] = site.rounds
  if (!dome) throw new Error('The dome of مرقد النوبختي is not on the map')
  const place = model.local(dome.x, dome.y)
  addDome(model, place, dome.radius)
  return [{ ring, foot: -0.5, top: UP.wall }, roundOf(model, place, dome.radius, UP.wall, UP.tip)]
}

/** One wide round arch between two slim ones. The photo shows it on one side, and the others follow it. */
function archesOf({ length }: Facade): Arch[] {
  if (length < 10) return []
  const middle = length / 2
  return [
    { middle, width: 5.1, foot: 1.5, spring: 5.5, top: 8.05, style: 'round', steps: 10 },
    ...[-1, 1].map((side): Arch => ({
      ...{ middle: middle + side * (middle - 1.8), width: 1.3, style: 'round' },
      ...{ foot: 1.5, spring: 6.9, top: 7.55 },
    })),
  ]
}

const openings = (wall: Facade): Opening[] =>
  archesOf(wall).map((shape) => archedOpening(shape, 0.5, EDGE, GLASS))

const rectangleAround = ({ middle, width, foot, top }: Arch): number[] =>
  rectangle(middle - width / 2, foot, middle + width / 2, top)

function addDome(model: Shaper, place: readonly [number, number], radius: number): void {
  const band = (from: number, to: number, out: number, stuff: Stuff, motifs: number): void =>
    model.turned(
      [...place, from],
      [
        [0, radius + out],
        [to - from, radius + out],
        [to - from + 0.01, radius - 0.2],
      ],
      56,
      stuff,
      { motifs },
    )
  band(UP.wall - 0.1, UP.teal, 0.05, TEAL, 56)
  band(UP.teal, UP.verses, 0.1, VERSES, 42)
  band(UP.verses, UP.dome, 0.1, FLOWERS, 28)
  band(UP.dome - 0.06, UP.dome + 0.06, 0.17, EDGE, 40)
  const rings = domeRings(radius, UP.tip - UP.dome, { belly: 1.17, shoulder: 0.44, steps: 18 })
  model.turned([...place, UP.dome], rings, 64, DOME, { motifs: 44 })
  addFinial(model, [...place, UP.tip - 0.05], 2.6, IRON)
}
