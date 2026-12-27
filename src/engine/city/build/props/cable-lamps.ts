import { LAMP_COLOUR } from '@/config/facade.ts'
import { LAMPS } from '@/config/street-life.ts'
import { at } from '@/shared/outline.ts'
import type { Lot } from '../lots.ts'
import { addTurned, type Ring } from '../lathe.ts'
import { rgb, type Corner, type Detail, type MeshWriter } from '../mesh-writer.ts'
import type { Promenade } from '../promenade.ts'

const BELL: readonly Ring[] = [
  [0, 0.3],
  [0.05, 0.27],
  [0.13, 0.17],
  [0.19, 0.1],
  [0.24, 0.07],
  [0.36, 0.05],
  [0.36, 0],
]
/** Seen from below: the white inside of the bell with the lamp in its middle. */
const INSIDE: readonly Ring[] = [
  [-0.05, 0],
  [-0.02, 0.09],
  [0.02, 0.24],
  [0.03, 0.29],
]
const PARTS = 8
const THICK = 0.014
const NOTHING: Detail = [0, 0, 0, 0]

/** The nearest wall in one direction that is high enough to hold a cable, in metres. */
function toHouse(
  x: number,
  y: number,
  dx: number,
  dy: number,
  lots: readonly Lot[],
): number | null {
  let nearest: number = LAMPS.widest
  let holds = false
  for (const { building } of lots) {
    const outline = building.rings[0] ?? []
    for (let i = 0; i < outline.length; i += 2) {
      const [px, py] = [at(outline, i) - x, at(outline, i + 1) - y]
      const [wx, wy] = [
        at(outline, i + 2) - at(outline, i),
        at(outline, i + 3) - at(outline, i + 1),
      ]
      const cross = dx * wy - dy * wx
      if (Math.abs(cross) < 1e-9) continue
      const metres = (px * wy - py * wx) / cross
      const along = (px * dy - py * dx) / cross
      if (metres <= 0 || metres >= nearest || along < 0 || along > 1) continue
      nearest = metres
      holds = building.height > LAMPS.height + 0.5
    }
  }
  return holds ? nearest : null
}

/** Bell lamps on cables from house to house, above the middle of the street. */
export function addCableLamps(
  mesh: MeshWriter,
  promenades: readonly Promenade[],
  lots: readonly Lot[],
): void {
  const cable = rgb(LAMPS.cable)
  for (const { stops } of promenades) {
    let next = LAMPS.every / 2
    for (const { x, y, along, leftX, leftY } of stops) {
      if (along < next) continue
      const left = toHouse(x, y, leftX, leftY, lots)
      const right = toHouse(x, y, -leftX, -leftY, lots)
      // Above a side street there is nothing to hold the cable, so the next good place gets it.
      if (left === null || right === null || left + right > LAMPS.widest) continue
      next = along + LAMPS.every
      const height = (away: number): number => {
        const share = (away + right) / (left + right)
        return LAMPS.height - LAMPS.sag * 4 * share * (1 - share)
      }
      const point = (part: number): Corner => {
        const away = -right + ((left + right) * part) / PARTS
        return [x + leftX * away, y + leftY * away, height(away)]
      }
      for (let part = 0; part < PARTS; part++)
        addCable(mesh, point(part), point(part + 1), [leftY, -leftX], cable)
      const middle = { x, y, up: height(0) - 0.4 }
      addTurned(mesh, BELL, { ...middle, sides: 14, colour: rgb(LAMPS.bell) })
      addTurned(mesh, INSIDE, { ...middle, sides: 14, colour: rgb(LAMP_COLOUR), surface: 'glow' })
    }
  }
}

/** A thin cable with three sides. */
function addCable(
  mesh: MeshWriter,
  a: Corner,
  b: Corner,
  [sideX, sideY]: readonly [number, number],
  colour: ReturnType<typeof rgb>,
): void {
  const around = [0, 1, 2].map((i) => {
    const angle = (i / 3) * Math.PI * 2
    return [Math.cos(angle), Math.sin(angle)] as const
  })
  const corner = ([x, y, up]: Corner, [aside, over]: readonly [number, number]): number =>
    mesh.corner(
      [x + sideX * aside * THICK, y + sideY * aside * THICK, up + over * THICK],
      [sideX * aside, sideY * aside, over],
      colour,
      'concrete',
      NOTHING,
    )
  const [from, to] = [around.map((d) => corner(a, d)), around.map((d) => corner(b, d))]
  for (let i = 0; i < 3; i++) {
    const n = (i + 1) % 3
    const [p, q, r, s] = [from[i], from[n], to[n], to[i]] as [number, number, number, number]
    mesh.triangle(p, r, q)
    mesh.triangle(p, s, r)
  }
}
