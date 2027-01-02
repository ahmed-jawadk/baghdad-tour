import { RAILWAYS_LETTERS, RAILWAYS_LETTERS_EN } from '@/content/shop-signs.ts'
import type { Ring } from '@/engine/city/build/lathe.ts'
import type { BoxWriter } from '@/engine/city/build/box-writer.ts'
import { Facade } from '../../kit/facade.ts'
import { block } from '../../kit/hall.ts'
import { rectangle } from '../../kit/outlines.ts'
import type { Shaper } from '../../kit/shaper.ts'
import { polished, smooth } from '../../kit/stuff.ts'
import { BRICK, EDGE, PALE, PORTICO, ROOF, SLAB, UP } from './plan.ts'

const BLUE = '#23357f'
const BOARD = smooth(BLUE)
const WHITE = smooth('#f2f1ec')
const DARK_GLASS = polished('#27352f')
const DOOR = smooth('#4b3526')
const COLUMNS = 8
const FLOOR = 0.75

/** Eight columns with palm leaves on top, glass with thin upright ribs behind them, and the board of the railways. */
export function addPortico(model: Shaper, near: Shaper, signs: BoxWriter): void {
  const { left, right, glass, front } = PORTICO
  const wide = right - left
  const middle = (left + right) / 2
  const back = new Facade(model, [left, glass], [right, glass])
  back.raised([rectangle(0, FLOOR, wide, UP.columns)], -0.5, 0.04, DARK_GLASS)
  const ribs = 27
  for (let i = 0; i <= ribs; i++) {
    const along = (i / ribs) * wide
    const thick = i % 4 ? 0.24 : 0.9
    back.box(along, FLOOR, 0, [thick, 0.55, UP.columns - FLOOR], i % 4 ? SLAB : BRICK)
  }
  back.box(wide / 2, 3.9, 0, [wide, 0.5, 0.35], SLAB)
  for (const along of [-7.4, 0, 7.4]) back.box(wide / 2 + along, FLOOR, 0.05, [2.6, 0.1, 2.9], DOOR)

  // The floor of the porch with its steps.
  model.box([middle, (glass + front) / 2, -0.3], [wide, front - glass, FLOOR + 0.3], PALE)
  for (let i = 0; i < 4; i++)
    model.box(
      [middle, front + (i + 0.5) * 0.38, -0.3],
      [wide, 0.38, FLOOR + 0.3 - (i + 1) * 0.15],
      PALE,
    )

  for (let i = 0; i < COLUMNS; i++)
    addColumn(model, near, left + 1.5 + (i / (COLUMNS - 1)) * (wide - 3), front - 1.1)

  const beam = block(left, glass - 0.4, right, front)
  model.prism([beam], UP.columns, UP.beam, EDGE, ROOF)
  model.plate([beam], UP.columns, SLAB, true)
  const face = new Facade(model, [left, front], [right, front])
  face.box(wide / 2, UP.beam - 0.35, 0, [wide, 0.5, 0.4], SLAB)
  face.box(wide / 2, UP.columns + 0.9, 0, [wide, 0.12, 0.16], SLAB)
  addBoard(face, signs)
}

function addColumn(model: Shaper, near: Shaper, right: number, front: number): void {
  const high = UP.columns - FLOOR
  const shaft: readonly Ring[] = [
    [0, 0.72],
    [0.3, 0.72],
    [0.31, 0.56],
    [high - 1.6, 0.52],
    [high - 1.55, 0.6],
    [high - 0.25, 0.74],
    [high, 0.74],
  ]
  model.turned([right, front, FLOOR], shaft, 16, PALE_BRICK)
  // Narrow leaves stand around the head.
  for (let i = 0; i < 12; i++) {
    const leaf = near.at(right, front, (i / 12) * Math.PI * 2)
    leaf.rod(
      [0.6, 0, UP.columns - 1.5],
      [0.76, 0, UP.columns - 0.3],
      0.1,
      i % 2 ? PALE : PALE_BRICK,
      4,
      0.03,
    )
  }
}
const PALE_BRICK = smooth('#d3a97c')

/** «الشركة العامة للسكك الحديد العراقية», blue and white, as long as the porch. */
function addBoard(face: Facade, signs: BoxWriter): void {
  const { length } = face
  const [foot, top] = [UP.beam + 0.05, UP.board]
  face.box(length / 2, foot, -0.35, [length, 0.35, top - foot], BOARD, true)
  for (const up of [foot + 0.14, top - 0.22])
    face.box(length / 2, up, 0, [length - 0.3, 0.04, 0.07], WHITE)
  // Upright white stripes at both ends, like sleepers of a track.
  for (const side of [-1, 1])
    for (let i = 0; i < 9; i++)
      face.box(
        length / 2 + side * (length / 2 - 0.9 - i * 0.42),
        foot + 0.28,
        0,
        [0.22, 0.04, top - foot - 0.58],
        WHITE,
      )
  const sign = { up: foot + 0.1, out: 0.05, wide: 7.4, board: BLUE, writing: '#f5f4ef' }
  face.sign(signs, { ...sign, along: length * 0.68, picture: RAILWAYS_LETTERS })
  face.sign(signs, { ...sign, along: length * 0.31, picture: RAILWAYS_LETTERS_EN })
}
