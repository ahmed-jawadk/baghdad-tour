import { color, float, mix, select, smoothstep, vec3 } from 'three/tsl'
import { chance, type Float, type Vec2, type Vec3 } from './parts.ts'

export interface ShopWindow {
  readonly room: Vec3
  /** How much of the sky the surface mirrors, from 0 to 1. */
  readonly mirror: Float
  readonly lamp: Vec3
}

/** An open shop with full shelves and a warm lamp, or a closed one behind a metal shutter. */
export function shopWindow({
  glass,
  half,
  luck,
  second,
  shop,
  detailed,
}: {
  /** Where the line of sight meets the back of the opening, from its middle. */
  readonly glass: Vec2
  readonly half: Vec2
  readonly luck: Float
  readonly second: Float
  /** A number that belongs to this one shop. */
  readonly shop: Float
  /** 1 when single goods are large enough on screen. */
  readonly detailed: Float
}): ShopWindow {
  const ribs = glass.y.mul(56).sin().mul(0.13).add(0.9)
  const metal = mix(
    mix(color('#8d8f8c'), color('#5f7a86'), select(second.greaterThan(0.6), 1, 0)),
    color('#7c6a4f'),
    select(second.lessThan(0.22), 1, 0),
  )
  const open = luck.greaterThan(0.42)
  // Only soft spots of colour, because nobody can read the goods from the street.
  const shelf = glass.y.add(1.4).div(0.46)
  const item = glass.x.div(0.17).add(shelf.floor().mul(3.7))
  const pick = chance(item.floor(), shelf.floor(), shop)
  const kindOf = chance(item.div(4).floor(), shelf.floor(), shop.add(11))
  const wares = mix(
    mix(color('#8a6a4a'), color('#a8a08c'), kindOf),
    mix(color('#6d3c30'), color('#4d6a68'), pick),
    select(kindOf.greaterThan(0.72), 0.7, 0.15),
  )
  const filled = shelf.fract().lessThan(pick.mul(0.4).add(0.45))
  const shelves = mix(float(0.42), select(filled, pick.mul(0.35).add(0.5), 0.14), detailed)
  const deep = smoothstep(half.x, half.x.mul(0.35), glass.x.abs()).mul(0.5).add(0.5)
  const goods = wares.mul(shelves).mul(deep)
  const lit = smoothstep(-1.5, 1.2, glass.y).mul(0.6).add(0.4)
  return {
    room: select(open, goods.mul(0.8), metal.mul(ribs)) as unknown as Vec3,
    mirror: select(open, 0.45, 0.1) as unknown as Float,
    lamp: select(open, goods.mul(color('#ffc98a')).mul(lit).mul(0.5), vec3(0)) as unknown as Vec3,
  }
}
