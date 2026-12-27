import type { Texture } from 'three/webgpu'
import {
  color,
  float,
  If,
  ivec2,
  mix,
  select,
  smoothstep,
  textureLoad,
  vec2,
  vec3,
} from 'three/tsl'
import { ARRANGEMENTS, CLOSED, type Arrangement } from '@/config/goods.ts'
import { chance, type Float, type Vec2, type Vec3, type Vec4 } from './parts.ts'

export interface ShopWindow {
  readonly room: Vec3
  /** How much of the sky the surface mirrors, from 0 to 1. */
  readonly mirror: Float
  readonly lamp: Vec3
}

/** Metres from the door to the wall at the back. */
const DEEP = 2.7

/** 1 where `value` lies between two borders, with soft edges of the size of a pixel. */
function between(value: Float, from: Float | number, to: Float | number, pixel: Float): Float {
  const [low, high] = [from, to].map((edge) => (typeof edge === 'number' ? float(edge) : edge)) as [
    Float,
    Float,
  ]
  return smoothstep(low.sub(pixel), low.add(pixel), value).mul(
    smoothstep(high.add(pixel), high.sub(pixel), value),
  ) as unknown as Float
}

/**
 * What you see in the door of a shop. An open shop is a real room: the shader follows the line of sight until it meets
 * the back wall, a side wall, the floor or the ceiling, and draws the goods of the trade there. So the view changes
 * while you ride past, although the wall is flat.
 */
export function shopWindow({
  place,
  slope,
  half,
  code,
  shop,
  second,
  pixel,
  goods,
}: {
  /** Where the line of sight passes the door, from its middle. */
  readonly place: Vec2
  /** How far it moves to the side and up for every metre into the shop. */
  readonly slope: Vec2
  readonly half: Vec2
  /** What the shop sells, or how it is closed. */
  readonly code: Float
  /** A number that belongs to this one shop. */
  readonly shop: Float
  readonly second: Float
  /** Metres that one pixel covers. */
  readonly pixel: Float
  readonly goods: Texture
}): ShopWindow {
  const room = vec3(0).toVar()
  const lamp = vec3(0).toVar()
  const mirror = float(0.1).toVar()

  If(code.lessThan(1.5), () => {
    // Folding wooden doors with two panels above each other, or a metal shutter.
    const leaf = place.x.add(half.x).div(0.46)
    const x = leaf.fract().sub(0.5).mul(0.46)
    const up = place.y.add(half.y)
    const gap = smoothstep(float(0.215).sub(pixel), 0.23, x.abs())
    const tall = up.sub(select(up.greaterThan(1.15), 1.9, 0.6)).abs()
    const rim = between(
      x
        .abs()
        .sub(0.15)
        .max(tall.sub(select(up.greaterThan(1.15), 0.62, 0.42))),
      -0.025,
      0.012,
      pixel.mul(0.7),
    )
    const wood = mix(color('#5d3022'), color('#6f4630'), second)
      .mul(chance(leaf.floor(), float(2), shop).mul(0.16).add(0.92))
      .mul(rim.mul(0.4).oneMinus())
      .mul(gap.mul(0.75).oneMinus())
    const far = smoothstep(0.02, 0.06, pixel)
    const ribs = mix(place.y.mul(56).sin().mul(0.13).add(0.9), float(0.9), far)
    const metal = mix(
      mix(color('#8d8f8c'), color('#5f7a86'), select(second.greaterThan(0.6), 1, 0)),
      color('#7c6a4f'),
      select(second.lessThan(0.22), 1, 0),
    ).mul(ribs)
    room.assign(select(code.round().equal(CLOSED.doors), wood, metal))
  }).Else(() => {
    const look = (row: number): Vec4 =>
      textureLoad(goods, ivec2(code.round().toInt(), row)) as unknown as Vec4
    const [first, other] = [look(0).toVar(), look(1).toVar()]
    const [third, fourth] = [look(2).rgb.toVar(), look(3).rgb.toVar()]
    const is = (name: Arrangement) => first.a.mul(255).round().equal(ARRANGEMENTS.indexOf(name))
    const colourOf = (pick: Float): Vec3 =>
      select(
        pick.lessThan(0.25),
        first.rgb,
        select(pick.lessThan(0.5), other.rgb, select(pick.lessThan(0.75), third, fourth)),
      ) as unknown as Vec3

    // Which wall does the line of sight meet first?
    const flat = (value: Float): Float =>
      select(value.abs().lessThan(0.0001), 0.0001, value) as unknown as Float
    const toSide = slope.x.sign().mul(half.x).sub(place.x).div(flat(slope.x))
    const toLevel = slope.y.sign().mul(half.y).sub(place.y).div(flat(slope.y))
    const depth = toSide.min(toLevel).min(DEEP).toVar()
    const hit = place.add(slope.mul(depth)).toVar()
    const level = toLevel.lessThan(toSide.min(DEEP))
    const onSide = toSide.lessThan(DEEP)
    const along = select(onSide, depth.add(slope.x.sign().mul(7)).add(20), hit.x.add(9)).toVar()
    const up = hit.y.add(half.y).toVar()
    const soft = pixel.mul(1.3).toVar()
    /** Far away, single goods are smaller than a pixel, and only their mixed colour is left. */
    const near = smoothstep(0.06, 0.02, soft).toVar()
    const mixed = first.rgb.add(other.rgb).add(third).add(fourth).mul(0.25)
    const wares = mixed.mul(0.6).toVar()
    const glow = float(0).toVar()

    /** Divides the wall into shelves and places. Gives the position inside one place, and two numbers of its own. */
    const shelf = (high: number, wide: number) => {
      const row = up.div(high).floor()
      const cell = along.div(wide).add(row.mul(0.37))
      return {
        x: cell.fract().sub(0.5).mul(wide),
        y: up.sub(row.mul(high)),
        pick: chance(cell.floor(), row, shop),
        size: chance(cell.floor().add(31), row, shop),
        group: chance(cell.div(4).floor(), row, shop.add(11)),
      }
    }
    const board = color('#5a4433')
    const back = color('#2b231d')

    If(is('packs'), () => {
      const { x, y, group, size } = shelf(0.42, 0.17)
      const body = between(y, 0.03, size.mul(0.12).add(0.22), soft).mul(
        between(x.abs(), -1, 0.078, soft),
      )
      const label = between(y, 0.1, 0.17, soft).mul(0.35)
      wares.assign(mix(back, mix(colourOf(group), vec3(0.8, 0.76, 0.66), label), body))
      wares.assign(mix(board, wares, smoothstep(0.02, 0.035, y)))
    })
      .ElseIf(is('books'), () => {
        const { x, y, pick, size } = shelf(0.36, 0.045)
        const body = between(y, 0.025, size.mul(0.09).add(0.2), soft).mul(
          between(x.abs(), -1, 0.019, soft.mul(0.5)),
        )
        const band = between(y, 0.14, 0.16, soft.mul(0.5)).mul(0.4)
        const cover = colourOf(pick).mul(size.mul(0.5).add(0.7))
        wares.assign(mix(back, mix(cover, color('#d9b862'), band), body))
        wares.assign(mix(board, wares, smoothstep(0.015, 0.03, y)))
      })
      .ElseIf(is('hung'), () => {
        const { x, y, pick, size } = shelf(1.25, 0.13)
        const cloth = between(y, size.mul(0.4).add(0.12), 1.08, soft).mul(
          between(x.abs(), -1, 0.056, soft),
        )
        const folds = x.mul(90).sin().mul(0.14).add(0.86)
        wares.assign(mix(back.mul(1.5), colourOf(pick).mul(mix(float(0.86), folds, near)), cloth))
        wares.assign(mix(wares, vec3(0.5), between(y, 1.1, 1.125, soft)))
      })
      .ElseIf(is('pairs'), () => {
        const { x, y, group, size } = shelf(0.3, 0.13)
        const shoe = smoothstep(0.052, 0.036, vec2(x, y.sub(0.07).mul(0.8)).length())
        wares.assign(mix(color('#b9a98c'), colourOf(group).mul(size.mul(0.4).add(0.8)), shoe))
        wares.assign(mix(board.mul(1.6), wares, smoothstep(0.02, 0.03, y)))
      })
      .ElseIf(is('rounds'), () => {
        const { x, y, group, pick } = shelf(0.34, 0.17)
        // Not all of one size, and a little flat, as loaves, cakes and melons are.
        const wide = pick.mul(0.022).add(0.062)
        const away = vec2(x, y.sub(0.095).mul(1.3)).length()
        const disc = smoothstep(wide.add(soft), wide.sub(soft), away)
        const light = vec2(x.add(0.02), y.sub(0.12)).length()
        const shaded = smoothstep(0.1, 0, light).mul(0.7).add(0.6)
        wares.assign(
          mix(back.mul(1.6), colourOf(group).mul(pick.mul(0.25).add(0.85)).mul(shaded), disc),
        )
        wares.assign(mix(board, wares, smoothstep(0.02, 0.035, y)))
      })
      .ElseIf(is('jars'), () => {
        const { x, y, pick } = shelf(0.31, 0.115)
        const glass = between(x.abs(), -1, 0.043, soft)
        const filled = between(y, 0.03, 0.18, soft).mul(glass)
        const lid = between(y, 0.18, 0.215, soft).mul(glass)
        const shiny = between(x, -0.03, -0.018, soft.mul(0.5)).mul(0.35)
        wares.assign(mix(back, colourOf(pick).mul(shiny.add(1)), filled))
        wares.assign(mix(wares, color('#c9b98f'), lid))
        wares.assign(mix(board, wares, smoothstep(0.02, 0.03, y)))
      })
      .ElseIf(is('rolls'), () => {
        const { x, y, pick, size } = shelf(0.95, 0.14)
        const round = x.div(0.07).pow(2).oneMinus().max(0).sqrt()
        const roll = between(y, 0.03, size.mul(0.12).add(0.78), soft)
        wares.assign(mix(back, colourOf(pick).mul(round.mul(0.7).add(0.35)), roll))
      })
      .ElseIf(is('screens'), () => {
        const { x, y, pick, size } = shelf(0.33, 0.12)
        const body = between(x.abs(), -1, 0.045, soft).mul(between(y, 0.04, 0.24, soft))
        const screen = between(x.abs(), -1, 0.038, soft).mul(between(y, 0.055, 0.225, soft))
        const lit = select(size.greaterThan(0.45), 1, 0)
        wares.assign(mix(color('#cfd3d4'), color('#17181b'), body))
        wares.assign(mix(wares, colourOf(pick), screen.mul(lit)))
        glow.assign(screen.mul(lit).mul(0.6))
        wares.assign(mix(vec3(0.75), wares, smoothstep(0.015, 0.025, y)))
      })
      .ElseIf(is('jewels'), () => {
        const { x, y, pick, size } = shelf(0.3, 0.16)
        // A chain hangs like a bow, and rings lie below it.
        const bow = vec2(x, y.sub(0.2)).length().sub(0.055).abs()
        const chain = smoothstep(float(0.006).add(soft), 0.003, bow).mul(smoothstep(0.215, 0.2, y))
        const ring = smoothstep(float(0.014).add(soft), 0.008, vec2(x, y.sub(0.07)).length())
        const golden = chain.max(ring).mul(select(pick.greaterThan(0.12), 1, 0))
        wares.assign(mix(first.rgb.mul(0.7), other.rgb.mul(size.mul(0.4).add(0.9)), golden))
        glow.assign(golden.mul(0.5))
      })
      .Else(() => {
        // A room for guests: wooden panels, plaster above them, pictures and wall lamps.
        const panel = along.div(0.62).fract().sub(0.5).abs()
        const low = smoothstep(float(1.05).add(soft), float(1.05).sub(soft), up)
        const wood = first.rgb.mul(smoothstep(0.47, 0.44, panel).mul(0.35).add(0.65))
        const place2 = vec2(along.div(1.24).fract().sub(0.5).mul(1.24), up.sub(1.72))
        const frame = between(place2.x.abs(), -1, 0.24, soft).mul(
          between(place2.y.abs(), -1, 0.17, soft),
        )
        const inner = between(place2.x.abs(), -1, 0.2, soft).mul(
          between(place2.y.abs(), -1, 0.13, soft),
        )
        const plaster = mix(other.rgb, third, frame)
        const picture = mix(
          plaster,
          fourth.mul(chance(along.div(1.24).floor(), float(5), shop).add(0.4)),
          inner,
        )
        wares.assign(mix(picture, wood, low))
        const bulb = vec2(
          along.div(1.24).add(0.5).fract().sub(0.5).mul(1.24),
          up.sub(1.95),
        ).length()
        glow.assign(smoothstep(0.42, 0.02, bulb).pow(2).mul(1.6))
      })

    // Floor tiles, and a pale ceiling with a lamp.
    If(level, () => {
      const tile = hit.x.div(0.4).floor().add(depth.div(0.4).floor()).mod(2)
      const floor = mix(vec3(0.33, 0.29, 0.24), vec3(0.4, 0.36, 0.3), tile)
      const bulb = smoothstep(0.55, 0.1, vec2(hit.x, depth.sub(1.2)).length())
      wares.assign(select(slope.y.lessThan(0), floor, vec3(0.5, 0.46, 0.4)))
      glow.assign(select(slope.y.lessThan(0), 0, bulb.mul(3)))
    })

    // Daylight fades with every step into the shop, and lamps take over.
    const daylight = depth.mul(-0.62).exp().mul(0.62)
    const strength = other.a
    const warm = color('#ffcf94')
    const under = smoothstep(-0.3, 2.6, up).mul(0.65).add(0.35)
    room.assign(wares.mul(daylight))
    lamp.assign(
      wares
        .mul(warm)
        .mul(under)
        .mul(strength)
        .mul(0.62)
        .add(warm.mul(glow).mul(wares.add(0.12)).mul(0.9)),
    )
    mirror.assign(0.06)
  })
  return { room, mirror, lamp } as unknown as ShopWindow
}
