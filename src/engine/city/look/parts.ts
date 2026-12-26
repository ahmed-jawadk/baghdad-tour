/** Small shader pieces that several materials share. */
import {
  attribute,
  Fn,
  fwidth,
  hash,
  positionWorld,
  property,
  renderGroup,
  select,
  smoothstep,
  texture,
  uniform,
  vec2,
  vec3,
} from 'three/tsl'
import type { Node, Texture } from 'three/webgpu'
import { SURFACES, type Surface } from '../build/mesh-writer.ts'

export type Float = Node<'float'>
export type Vec2 = Node<'vec2'>
export type Vec3 = Node<'vec3'>
export type Vec4 = Node<'vec4'>

/** Seconds since the start, for waves and leaves. */
export const time = uniform(0).setGroup(renderGroup)

/** Light that a surface sends out by itself, such as the sky in a window. Set in the colour, read in the emission. */
export const shine = property('vec3', 'cityShine')

const tint = attribute('tint', 'vec4') as unknown as Vec4
/** The colour of a corner. Files store colours for the eye, and light needs them linear. */
export const surfaceColour = tint.rgb.pow(2.2).toVarying('cityColour') as unknown as Vec3
export const surfaceCode = tint.a.mul(255).round() as unknown as Float
export const detail = attribute('detail', 'vec4') as unknown as Vec4

export const isSurface = (surface: Surface): Node<'bool'> =>
  surfaceCode.equal(SURFACES.indexOf(surface)) as unknown as Node<'bool'>

/** A number from 0 to 1 that is always the same for the same three whole numbers. */
export const chance = (a: Float, b: Float, c: Float): Float =>
  hash(a.add(b.mul(131)).add(c.mul(7919)).add(100_000)) as unknown as Float

/** 1 inside a rectangle around zero and 0 outside, with an edge exactly one pixel wide, so nothing flickers far away. */
export const rectangle = Fn(([place, half, pixel]: [Vec2, Vec2, Vec2]) => {
  const side = half.sub(place.abs()).div(pixel.max(0.0001)).add(0.5).clamp(0, 1)
  return side.x.mul(side.y)
})

/** Thin lines every `every` metres. They fade out before they become too fine to see. */
export const lines = Fn(([place, every, width]: [Float, Float, Float]) => {
  const pixel = fwidth(place)
  const away = place.div(every).fract().sub(0.5).abs().mul(every)
  const line = smoothstep(every.mul(0.5).sub(width).sub(pixel), every.mul(0.5), away)
  return line.mul(smoothstep(every.mul(0.5), every.mul(0.12), pixel))
})

export const patches = (noise: Texture, place: Vec2, metres: number): Vec4 =>
  texture(noise, place.div(metres)) as unknown as Vec4

/** Where to look into a pattern so that it lies flat on the ground and stands upright on walls. */
export const wrapped = (normalUp: Float): Vec2 =>
  select(
    normalUp.abs().greaterThan(0.5),
    positionWorld.xz,
    vec2(positionWorld.x.add(positionWorld.z), positionWorld.y),
  )

/** Three colour bytes that were packed into one number, made linear for light. */
export const unpackColour = (packed: Float): Vec3 => {
  const channel = (divide: number): Float => packed.div(divide).floor().mod(256).div(255)
  return vec3(channel(65536), channel(256), channel(1)).pow(2.2)
}
