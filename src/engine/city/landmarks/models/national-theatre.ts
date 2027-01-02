import type { Ring } from '@/engine/city/build/lathe.ts'
import { Facade, facadesOf } from '../kit/facade.ts'
import { addFlag } from '../kit/flag.ts'
import { addHall, block, longest, wallsFacing } from '../kit/hall.ts'
import { rectangle } from '../kit/outlines.ts'
import { addParapet, DARK_GLASS } from '../kit/parts.ts'
import type { Shaper } from '../kit/shaper.ts'
import { addShell } from '../kit/shell.ts'
import { smooth, stone } from '../kit/stuff.ts'
import { blockOf, outlineOf, roundOf, standOn, type ModelBuilder } from '../model.ts'

const MARBLE = stone('#e4e2dc', 0.35)
const EDGE = smooth('#d5d2ca')
const GREY = smooth('#70777d')
const CREAM = smooth('#dfc993')
const TENT = smooth('#8a8873')
const SEAM = smooth('#6f6d5b')
const ROOF = smooth('#c3b28c')
const GAP = smooth('#3a3d40')

/** The arches are 11.3 m high in one source. They are the scale for everything else in the photo of 2010. */
const UP = { front: 13.8, side: 10.5, arch: 11.3, box: 19, tent: [14.6, 20.6] } as const
/** Everything in front of this line is white marble. Left, back, right, front of the plain box and of the tent. */
const MARBLE_FROM = -2
const BOX = [-16, -33, 25, -12] as const
const ROOFED = { left: -19, right: 19, back: -13.5, front: 22 } as const
const FLAG = { place: [-12, 41], high: 22, long: 6, turn: 0.2 } as const
const PEAKS = [
  [-6.5, 4],
  [6.5, 4],
] as const

/** المسرح الوطني by راسم عمر أحمد: marble, four pointed arches, and a roof like a tent. */
export const buildNationalTheatre: ModelBuilder = (site, { main, signs }) => {
  const ring = outlineOf(site)
  const model = standOn(ring, [-0.63, 0.78], main)
  const own = model.localRing(ring)
  const walls = facadesOf(model, own)
  const front = longest(wallsFacing(walls))
  model.plate([own], UP.front - 0.3, ROOF)
  for (const wall of walls) {
    const middle = wall.place(wall.length / 2, 0, 0)
    const marble = middle[1] > MARBLE_FROM
    wall.wall(rectangle(0, -0.4, wall.length, UP.front), [], marble ? MARBLE : CREAM)
    addParapet(wall, UP.front - 0.1, 0.25, marble ? EDGE : CREAM, 0.05)
    // Between two slabs of marble there is a dark upright gap.
    if (marble && wall !== front && wall.length > 4)
      wall.box(wall.length - 0.25, 0, 0, [0.5, 0.04, UP.front - 0.3], GAP)
  }
  addArches(front)
  const [l, b, r, f] = BOX
  for (const wall of addHall(model, block(l, b, r, f), {
    ...{ foot: UP.side, high: UP.box, wall: CREAM, edge: CREAM, roof: ROOF },
  }))
    for (let i = 1; i * 5.5 < wall.length; i++)
      wall.box(i * 5.5, UP.front, 0, [0.14, 0.03, UP.box - UP.front], GAP)
  addTent(model)
  addFlag(model, signs, FLAG.place, FLAG)
  return [
    { ring, foot: -0.5, top: UP.front },
    blockOf(model, BOX, UP.front, UP.box),
    roundOf(model, FLAG.place, 0.25, -0.5, FLAG.high),
  ]
}

/** The curve of a keel turned upside down: round at the shoulders, and drawn out to a point. */
const KEEL: readonly Ring[] = [
  [0, 1],
  [0.16, 0.97],
  [0.34, 0.86],
  [0.5, 0.68],
  [0.64, 0.46],
  [0.78, 0.26],
  [0.9, 0.11],
  [1, 0],
]

function keel(middle: number, wide: number, foot: number, spring: number, top: number): number[] {
  const side = (way: number): [number, number][] =>
    KEEL.map(([up, out]) => [middle + (way * out * wide) / 2, spring + up * (top - spring)])
  const left = side(-1).slice(0, -1).reverse()
  return [...[middle - wide / 2, foot, middle + wide / 2, foot], ...[...side(1), ...left].flat()]
}

/** Four grey frames that stand out from the wall, with two floors of glass behind them. */
function addArches(wall: Facade): void {
  const count = 4
  const pitch = wall.length / count
  const spring = 8.2
  for (let i = 0; i < count; i++) {
    const middle = (i + 0.5) * pitch
    for (const [foot, high] of [
      [2.9, 2.5],
      [6.5, 3.2],
    ] as const) {
      wall.box(middle, foot, 0.02, [pitch * 0.74, 0.03, high], DARK_GLASS)
      for (const aside of [-0.25, 0, 0.25])
        wall.box(middle + aside * pitch * 0.74, foot, 0.05, [0.07, 0.04, high], EDGE)
    }
    wall.box(middle, 0.1, 0.02, [pitch * 0.7, 0.03, 2.1], GAP)
    const outer = keel(middle, pitch - 0.02, -0.3, spring, UP.arch)
    const inner = keel(middle, pitch - 1, -0.31, spring, UP.arch - 0.75)
    // The frame has no lower edge, so the hole runs out through its foot.
    wall.raised([frameOf(outer, inner)], 0, 1.5, GREY)
  }
  wall.raised([rectangle(0.3, 2.1, wall.length - 0.3, 2.75)], 0, 1.3, GREY)
}

/** One outline around both legs and the curve. Both keels start with their two feet. */
function frameOf(outer: readonly number[], inner: readonly number[]): number[] {
  const around = [...outer.slice(2), ...outer.slice(0, 2)]
  const hole = [...inner.slice(2), ...inner.slice(0, 2)]
  const back: number[] = []
  for (let i = hole.length - 2; i >= 0; i -= 2) back.push(hole[i] ?? 0, hole[i + 1] ?? 0)
  return [...around, ...back]
}

/** Cloth of copper over two poles. It hangs through between them, and to all sides. */
function addTent(model: Shaper): void {
  const { left, right, back, front } = ROOFED
  const [low, high] = UP.tent
  const heightAt = (x: number, y: number): number => {
    const share = Math.max(
      ...PEAKS.map(([px, py]) => {
        const across = x < px ? (px - x) / (px - left) : (x - px) / (right - px)
        const along = y < py ? (py - y) / (py - back) : (y - py) / (front - py)
        return Math.max(0, 1 - Math.hypot(across ** 1.5, along ** 1.5) ** (2 / 3))
      }),
    )
    return low + (high - low) * share ** 1.75
  }
  addShell(
    model,
    (u, v) => {
      const [x, y] = [left + u * (right - left), front + v * (back - front)]
      return [x, y, heightAt(x, y)]
    },
    { pieces: [44, 34], stuff: TENT, left: true },
  )
  // Seams run over the cloth from the front to the back.
  for (let i = 1; i < 20; i++) {
    const x = left + (i / 20) * (right - left)
    for (let k = 0; k < 16; k++) {
      const [p, q] = [k, k + 1].map((n) => front + (n / 16) * (back - front)) as [number, number]
      model.rod([x, p, heightAt(x, p)], [x, q, heightAt(x, q)], 0.05, SEAM, 3)
    }
  }
  const under = block(left + 0.4, back + 0.4, right - 0.4, front - 0.4)
  model.prism([under], UP.front - 0.4, low + 0.1, CREAM)
  for (const [x, y] of PEAKS) model.rod([x, y, high - 0.3], [x, y, high + 0.5], 0.06, SEAM, 5)
}
