import type { Ring } from '@/engine/city/build/lathe.ts'
import { Shaper } from '../../kit/shaper.ts'
import { smooth, tiles } from '../../kit/stuff.ts'
import { BRICK, EDGE, HALL, UP } from './plan.ts'

const SHEETS = tiles('plain', '#86b3a0', 0.9)
const SEAM = smooth('#6a9a87')
const SIDES = 64

/** The flat green dome on its round steps of brick. */
export function addRotunda(model: Shaper): void {
  const { dome, radius } = HALL
  const [right, front] = dome
  const ring = (up: number, outline: readonly Ring[], stuff: typeof BRICK): void =>
    model.turned([right, front, up], outline, SIDES, stuff)
  ring(
    UP.attic,
    [
      [0, radius + 2.4],
      [UP.drum - UP.attic, radius + 2.4],
      [UP.drum - UP.attic + 0.01, radius],
    ],
    BRICK,
  )
  // Three low steps, each a little narrower.
  const step = (UP.dome - UP.drum) / 3
  for (let i = 0; i < 3; i++) {
    const wide = radius + 1.5 - i * 0.45
    ring(
      UP.drum + i * step,
      [
        [0, wide],
        [step, wide],
        [step + 0.01, radius - 1],
      ],
      i % 2 ? BRICK : EDGE,
    )
  }
  const high = UP.tip - UP.dome
  const outline = Array.from({ length: 15 }, (_, i): Ring => {
    const angle = (i / 14) * (Math.PI / 2)
    return [Math.sin(angle) * high, Math.cos(angle) * (radius - 0.1) + 0.01]
  })
  ring(UP.dome, outline, SHEETS)
  // The stairs for repairs run over the dome to its top.
  for (const turn of [0.35, 0.35 + Math.PI]) {
    const path = model.at(right, front, turn)
    for (let i = 0; i + 1 < outline.length; i++) {
      const [[lowUp, low], [topUp, top]] = [outline[i], outline[i + 1]] as [Ring, Ring]
      path.rod([low, 0, UP.dome + lowUp], [top, 0, UP.dome + topUp], 0.13, SEAM, 4)
    }
  }
}
