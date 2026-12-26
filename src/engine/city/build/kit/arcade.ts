import { ARCADE } from '@/config/facade.ts'
import type { Arcade } from '../lots.ts'
import { rgb, type Corner, type Detail, type MeshWriter, type Rgb } from '../mesh-writer.ts'
import { shade, type WallFrame } from './wall-frame.ts'

/**
 * The outline of a column from the street to the beam: height as a share of the whole, and thickness compared to the
 * shaft. A square block, a round cushion, a shaft that gets thinner towards the top, and a capital.
 */
const PROFILE: readonly (readonly [height: number, thickness: number])[] = [
  [0, 1.42],
  [0.045, 1.42],
  [0.06, 1.2],
  [0.09, 1],
  [0.5, 0.96],
  [0.86, 0.86],
  [0.875, 1],
  [0.89, 0.88],
  [0.94, 1.12],
  [0.965, 1.42],
  [1, 1.42],
]
const SIDES = 12
const COLUMN_PAINT = rgb('#e4d8bf')
const CEILING_WOOD = rgb('#8a6d4c')
const NOTHING: Detail = [0, 0, 0, 0]

/** Columns, the beam that they carry, and the wooden ceiling above the walk. */
export function addArcade(mesh: MeshWriter, { fronts, columns }: Arcade): void {
  const top = ARCADE.height - ARCADE.beam
  for (const [x, y] of columns) addColumn(mesh, x, y, top)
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
      CEILING_WOOD,
      'beams',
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
export function addBeam(frame: WallFrame, colour: Rgb): void {
  const { length } = frame.wall
  const { height, beam, edge } = ARCADE
  const light = shade(colour, 1.1)
  frame.add(length / 2, -edge, height - beam, [length, 0.5, beam], light)
  frame.add(length / 2, 0.1, height - 0.06, [length, 0.34, 0.2], light)
}

function addColumn(mesh: MeshWriter, x: number, y: number, top: number): void {
  let last: number[] = []
  PROFILE.forEach(([share, thickness], ring) => {
    const radius = ARCADE.radius * thickness
    const before = PROFILE[ring - 1] ?? [share, thickness]
    const after = PROFILE[ring + 1] ?? [share, thickness]
    const rise = (after[0] - before[0]) * top
    const narrower = (before[1] - after[1]) * ARCADE.radius
    const slant = Math.hypot(rise, narrower) || 1
    const corners = Array.from({ length: SIDES }, (_, i) => {
      const angle = (i / SIDES) * Math.PI * 2
      const [c, s] = [Math.cos(angle), Math.sin(angle)]
      const normal: Corner = [(c * rise) / slant, (s * rise) / slant, narrower / slant]
      return mesh.corner(
        [x + c * radius, y + s * radius, share * top],
        normal,
        COLUMN_PAINT,
        'concrete',
        NOTHING,
      )
    })
    if (last.length > 0)
      corners.forEach((corner, i) => {
        const next = (i + 1) % SIDES
        const [low, lowNext, highNext] = [last[i], last[next], corners[next]] as number[]
        mesh.triangle(low as number, lowNext as number, highNext as number)
        mesh.triangle(low as number, highNext as number, corner)
      })
    last = corners
  })
}
