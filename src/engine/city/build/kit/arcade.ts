import { ARCADE, IRON_COLOUR, LAMP_COLOUR, RASHID } from '@/config/facade.ts'
import { addTurned, type Ring } from '../lathe.ts'
import type { Arcade } from '../lots.ts'
import { rgb, type MeshWriter, type Rgb } from '../mesh-writer.ts'
import { shade, type WallFrame } from './wall-frame.ts'

/** The grey stone foot of a column: height in metres, and radius compared to the shaft. */
const FOOT: readonly Ring[] = [
  [0, 1.62],
  [0.13, 1.66],
  [0.2, 1.5],
  [0.23, 1.32],
  [0.3, 1.32],
  [0.36, 1.12],
  [0.36, 1],
]
/** The shaft and its capital: height as a share of what is left above the foot. */
const PLAIN: readonly Ring[] = [
  [0, 1.03],
  [0.3, 1.02],
  [0.62, 0.95],
  [0.885, 0.86],
  [0.89, 0.97],
  [0.905, 0.97],
  [0.91, 0.87],
  [0.935, 0.88],
  [0.955, 1.08],
  [0.97, 1.18],
  [0.985, 1.2],
]
/** With a bell of leaves, as at every second house. */
const LEAFY: readonly Ring[] = [
  [0, 1.03],
  [0.3, 1.02],
  [0.62, 0.95],
  [0.82, 0.86],
  [0.825, 0.98],
  [0.84, 0.98],
  [0.845, 0.9],
  [0.895, 1.02],
  [0.91, 1.22],
  [0.914, 0.98],
  [0.955, 1.1],
  [0.975, 1.42],
  [0.985, 1.4],
]
const SIDES = 14
const COLUMN_PAINTS = RASHID.columns.map(rgb)
const FOOT_STONE = rgb('#8b877e')
const CEILING = rgb('#b9ab90')

/** Columns, the beam that they carry, and the wooden ceiling above the walk. */
export function addArcade(mesh: MeshWriter, { fronts, columns }: Arcade, leafy: boolean): void {
  const top = ARCADE.height - ARCADE.beam
  const [first] = columns
  // One house has columns of one colour.
  const paint = COLUMN_PAINTS[Math.abs(Math.round((first?.[0] ?? 0) * 7)) % COLUMN_PAINTS.length]
  const { radius } = ARCADE
  const scaled = (rings: readonly Ring[], height: number): Ring[] =>
    rings.map(([up, thick]) => [up * height, thick * radius])
  const foot = FOOT.at(-1)?.[0] ?? 0
  for (const [x, y] of columns) {
    addTurned(mesh, scaled(FOOT, 1), { x, y, up: 0, sides: SIDES, colour: FOOT_STONE })
    addTurned(mesh, scaled(leafy ? LEAFY : PLAIN, top - foot + 0.06), {
      ...{ x, y, up: foot, sides: SIDES },
      colour: paint ?? FOOT_STONE,
    })
  }
  for (const { outer, inner } of fronts) {
    const across = ARCADE.depth
    mesh.quad(
      [
        [outer.bx, outer.by, ARCADE.height],
        [outer.ax, outer.ay, ARCADE.height],
        [inner.ax, inner.ay, ARCADE.height],
        [inner.bx, inner.by, ARCADE.height],
      ],
      [0, 0, -1],
      CEILING,
      'joists',
      [
        [outer.length, 0, 0, 0],
        [0, 0, 0, 0],
        [0, across, 0, 0],
        [outer.length, across, 0, 0],
      ],
    )
  }
}

/** Beam and mouldings along one front. The beam hangs below the upper wall and hides the ends of the ceiling. */
export function addBeam(frame: WallFrame, edge: number, colour: Rgb): void {
  const { length } = frame.wall
  const { height, beam } = ARCADE
  const light = shade(colour, 1.1)
  frame.add(length / 2, -edge, height - beam, [length, 0.5, beam], light)
  frame.add(length / 2, 0.1, height - 0.06, [length, 0.34, 0.2], light)
}

/** A black lantern with yellow glass on a short arm. */
export function addLantern(frame: WallFrame, along: number, up: number): void {
  const iron = rgb(IRON_COLOUR)
  frame.addFine(along, 0.13, up + 0.34, [0.04, 0.26, 0.04], iron)
  frame.addFine(along, 0.25, up, [0.13, 0.13, 0.26], rgb(LAMP_COLOUR), { finish: 'glow' })
  frame.addFine(along, 0.25, up + 0.26, [0.21, 0.21, 0.05], iron)
  frame.addFine(along, 0.25, up + 0.31, [0.1, 0.1, 0.07], iron)
  frame.addFine(along, 0.25, up - 0.04, [0.1, 0.1, 0.04], iron)
}

/** Takes the rain from the roof down to the beam. */
export function addDownpipe(frame: WallFrame, along: number, height: number): void {
  const paint = rgb(RASHID.pipe)
  const foot = ARCADE.height + 0.25
  frame.addFine(along, 0.09, foot, [0.09, 0.09, height - foot - 0.3], paint)
  frame.addFine(along, 0.1, height - 0.62, [0.17, 0.17, 0.2], paint)
  frame.addFine(along, 0.17, foot - 0.02, [0.09, 0.2, 0.09], paint)
}
