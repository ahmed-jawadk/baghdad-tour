import type { Local, Shaper } from '../kit/shaper.ts'
import { bronze, stone } from '../kit/stuff.ts'
import { blockOf, extentOf, outlineOf, standOn, type ModelBuilder } from '../model.ts'
import { skinOf } from '../sculpt/skin.ts'
import { FREEDOM_GROUPS, type Group } from './freedom-figures.ts'

/** Jawad Saleem and Rifat Chadirji, 1961: a wall of 50 × 10 m that floats 6 m above the garden. */
const WALL = { raised: 6, high: 10, thick: 1.3, drawn: 50 } as const
/** The two stands hold the wall between them. Seen from the side they become narrower towards the top. */
const STAND = { wide: 1.9, foot: 4.3, head: 2.3, high: 10.5 } as const
const TRAVERTINE = stone('#e2d2b2')

const FINE = { cell: 0.08, melt: 0.07, back: -0.12 } as const
const COARSE = { cell: 0.17, melt: 0.13, back: -0.18 } as const

export const buildFreedom: ModelBuilder = (site, { main, near, far, fine }) => {
  const ring = outlineOf(site)
  // It looks across the square, to the west.
  const model = standOn(ring, [-1, -0.8], main)
  const { wide } = extentOf(model.localRing(ring))
  const half = wide / 2
  const top = WALL.raised + WALL.high
  model.box([0, 0, WALL.raised], [wide - 0.6, WALL.thick, WALL.high], TRAVERTINE, { floor: true })
  for (const side of [-1, 1]) addStand(model.at(side * (half - STAND.wide / 2), 0))

  const surface = WALL.thick / 2
  const place: Local = [-half, surface, WALL.raised]
  const [close, distant] = [model.into(near), model.into(far)]
  for (const group of FREEDOM_GROUPS) {
    if (fine) close.sculpture(skinOf(group.shapes, FINE), place, bronze)
    distant.sculpture(skinOf(group.shapes, COARSE), place, bronze)
    addMetal(model, group, place)
  }
  const deep = STAND.foot
  return [
    blockOf(model, [-half, -deep, -half + STAND.wide, deep], -0.5, STAND.high),
    blockOf(model, [half - STAND.wide, -deep, half, deep], -0.5, STAND.high),
    blockOf(model, [-half, -surface, half, surface], WALL.raised, top),
  ]
}

function addStand(model: Shaper): void {
  const { wide, foot, head, high } = STAND
  model.box([0, 0, -0.4], [wide, foot * 2, high + 0.4], TRAVERTINE, { top: [1, head / foot] })
}

/** Iron bars and thin sheets of metal. They need no soft shapes. */
function addMetal(
  model: Shaper,
  { bars = [], sheets = [] }: Group,
  [left, front, up]: Local,
): void {
  for (const { from, to, thick } of bars)
    model.rod(
      [left + from[0], front + 0.12, up + from[1]],
      [left + to[0], front + 0.12, up + to[1]],
      thick,
      bronze,
    )
  for (const { corners, out } of sheets) {
    const at = (depth: number): Local[] =>
      corners.map(([along, height]) => [left + along, front + depth, up + height])
    const [back, face] = [at(-0.05), at(out)]
    // The corners run anticlockwise when you stand in front of the wall.
    model.face(face, bronze)
    face.forEach((corner, i) => {
      const next = (i + 1) % face.length
      model.face([corner, back[i], back[next], face[next]] as Local[], bronze)
    })
  }
}
