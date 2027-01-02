import type { BoxWriter } from '@/engine/city/build/box-writer.ts'
import { ZAWRAA_LETTERS } from '@/content/shop-signs.ts'
import { facadesOf, type Facade } from '../../kit/facade.ts'
import { block } from '../../kit/hall.ts'
import { arch, rectangle, type Arch } from '../../kit/outlines.ts'
import { DARK_ROOM } from '../../kit/parts.ts'
import type { Local, Shaper } from '../../kit/shaper.ts'
import { smooth, stone, tiles, type Stuff } from '../../kit/stuff.ts'
import { BRICK, EDGE, GATE, SMOOTH, STONE, TOWER } from './plan.ts'

const TURQUOISE = tiles('plain', '#1d7478', 0.3)
const BACK = stone('#c9ab78', 0.3)
const GOLD = smooth('#d9ab2c')
const NAVY = smooth('#252863')
/** How far the niche lies behind the wall. */
const DEEP = 0.4
const MEDAL = { up: 5.75, wide: 0.86, high: 1.14, ring: 0.1 } as const

/** Stone that curves outwards, below a thin slab. */
export function addCornice(
  model: Shaper,
  [right, front, up]: Local,
  [wide, deep, high]: Local,
  out: number,
  stuff: Stuff,
): void {
  const steps = [0, 0.16, 0.5, 1]
  const lift = [0, 0.4, 0.72, 0.9]
  const size = (share: number): readonly [number, number] => [
    wide + out * 2 * share,
    deep + out * 2 * share,
  ]
  for (let i = 1; i < steps.length; i++) {
    const [a, b] = [size(steps[i - 1] ?? 0), size(steps[i] ?? 0)]
    const [low, top] = [lift[i - 1] ?? 0, lift[i] ?? 0]
    model.box([right, front, up + low * high], [a[0], a[1], (top - low) * high], stuff, {
      top: [b[0] / a[0], b[1] / a[1]],
    })
  }
  const [w, d] = size(1.05)
  model.box([right, front, up + 0.9 * high], [w, d, high * 0.1], stuff, { floor: true })
}

/** A brick tower with a niche in front and behind, and a frieze of pale stone. */
export function addTower(model: Shaper, near: Shaper, signs: BoxWriter, side: 1 | -1): void {
  const [from, to] = side < 0 ? [-GATE.half, -TOWER.from] : [TOWER.from, GATE.half]
  const middle = (from + to) / 2
  const walls = facadesOf(model, block(from, -GATE.deep, to, GATE.deep))
  walls.forEach((wall, i) => {
    const outline = rectangle(0, -0.4, wall.length, TOWER.frieze)
    if (i % 2 === 0) addNiche(wall, wall.on(near), signs, outline)
    else {
      wall.wall(outline, [], BRICK)
      const panel = rectangle(wall.length * 0.28, 0, wall.length * 0.72, TOWER.niche - 0.3)
      wall.raised([panel], 0, 0.04, STONE)
    }
  })
  const [wide, deep] = [to - from, GATE.deep * 2]
  model.box([middle, 0, TOWER.frieze - 0.1], [wide + 0.3, deep + 0.3, 0.28], SMOOTH, {
    floor: true,
  })
  model.box(
    [middle, 0, TOWER.frieze],
    [wide + 0.16, deep + 0.16, TOWER.cornice - TOWER.frieze],
    STONE,
  )
  // Narrow upright slabs around the frieze.
  for (const wall of facadesOf(
    near,
    block(from - 0.08, -GATE.deep - 0.08, to + 0.08, GATE.deep + 0.08),
  )) {
    const count = Math.round(wall.length / 0.46)
    for (let k = 1; k < count; k++)
      wall.box((k / count) * wall.length, TOWER.frieze + 0.2, 0, [0.035, 0.012, 1.1], SMOOTH)
  }
  const size: Local = [wide + 0.16, deep + 0.16, TOWER.top - TOWER.cornice]
  addCornice(model, [middle, 0, TOWER.cornice], size, 0.6, SMOOTH)
}

/** An oval as a flat outline. */
const oval = (along: number, up: number, wide: number, high: number): number[] =>
  Array.from({ length: 32 }, (_, i) => {
    const angle = (i / 32) * Math.PI * 2
    return [along + Math.cos(angle) * wide, up + Math.sin(angle) * high]
  }).flat()

/** Turquoise brick below a pointed arch, with the name of the park in a dark blue oval and a small door below it. */
function addNiche(wall: Facade, fine: Facade, signs: BoxWriter, outline: number[]): void {
  const middle = wall.length / 2
  const shape = rectangle(middle - 1.85, -0.3, middle + 1.85, TOWER.niche)
  wall.wall(outline, [{ shape, deep: DEEP, side: EDGE, back: BACK }], BRICK)
  const framed = (one: Arch, wide: number, filling: Stuff, out: number): void => {
    const outer = { ...one, width: one.width + wide * 2, top: one.top + wide * 1.25 }
    wall.raised([arch(outer)], -DEEP, out, EDGE)
    wall.sheet([arch(one)], filling, out + 0.015)
  }
  framed({ middle, width: 2.5, foot: -0.2, spring: 6.9, top: 8.5 }, 0.24, TURQUOISE, -0.28)
  framed({ middle, width: 1.9, foot: -0.2, spring: 1.45, top: 2.5 }, 0.26, DARK_ROOM, -0.2)
  const { up, wide, high, ring } = MEDAL
  wall.raised([oval(middle, up, wide + ring, high + ring)], -0.27, -0.22, GOLD)
  wall.sheet([oval(middle, up, wide, high)], NAVY, -0.2)
  const writing = { along: middle, up: up - 0.15, out: -0.2, wide: 1.66 }
  fine.sign(signs, {
    ...writing,
    ...{ picture: ZAWRAA_LETTERS, board: '#252863', writing: '#d9ab2c' },
  })
}
