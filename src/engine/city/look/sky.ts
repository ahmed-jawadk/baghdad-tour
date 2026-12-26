import { Vector3 } from 'three/webgpu'
import {
  cameraPosition,
  color,
  exp,
  float,
  fog,
  Fn,
  max,
  mix,
  normalWorldGeometry,
  positionWorld,
  smoothstep,
  texture,
  vec2,
  vec3,
  vec4,
} from 'three/tsl'
import type { Node, Texture } from 'three/webgpu'
import { SKY, SUN } from '@/config/city.ts'

/** Points from the ground to the sun. */
export const SUN_DIRECTION = new Vector3(
  Math.sin(SUN.direction) * Math.cos(SUN.height),
  Math.sin(SUN.height),
  -Math.cos(SUN.direction) * Math.cos(SUN.height),
)
const sun = vec3(SUN_DIRECTION.x, SUN_DIRECTION.y, SUN_DIRECTION.z)

/** Colour of the sky in one direction. Windows, water and the haze use it too, so they always match. */
export const skyColour = Fn(([direction]: [Node<'vec3'>]) => {
  const up = direction.y.max(0)
  const low = mix(color(SKY.horizon), color(SKY.middle), smoothstep(0.0, 0.22, up))
  const base = mix(low, color(SKY.top), smoothstep(0.1, 0.8, up))
  const towards = direction.dot(sun).max(0)
  const glow = towards.pow(6).mul(0.3).add(towards.pow(48).mul(0.55))
  return base.add(color(SKY.glow).mul(glow).mul(up.oneMinus().max(0.25)))
})

/** The sky itself: colours, thin high clouds and the sun. */
export function skyBackground(noise: Texture): Node<'vec4'> {
  return Fn(() => {
    const direction = normalWorldGeometry.normalize()
    const place = direction.xz.div(direction.y.max(0.03).add(0.12))
    const thin = texture(noise, place.mul(vec2(0.05, 0.16))).r
    const torn = texture(noise, place.mul(vec2(0.21, 0.4)).add(0.3)).r
    const clouds = smoothstep(0.5, 0.95, thin.mul(0.72).add(torn.mul(0.34)))
      .mul(smoothstep(0.03, 0.3, direction.y))
      .mul(0.42)
    const towards = direction.dot(sun).max(0)
    const disc = smoothstep(0.99985, 0.99994, towards).mul(14)
    const sky = mix(skyColour(direction), color('#fff1da'), clouds)
    return vec4(sky.add(color(SUN.colour).mul(disc)), 1)
  })()
}

/** Dust in the air. It is thicker near the ground, so a view from high up stays clear. */
export function haze(): Node<'vec4'> {
  const ray = positionWorld.sub(cameraPosition)
  const amount = Fn(() => {
    const thickness = (height: Node<'float'>): Node<'float'> =>
      exp(height.max(0).negate().div(SKY.dustHeight))
    const [here, there] = [thickness(cameraPosition.y), thickness(positionWorld.y)]
    const climb = cameraPosition.y.max(0).sub(positionWorld.y.max(0)).toVar()
    // The average thickness along the way. For a level view both ends are the same.
    const level = climb.abs().lessThan(2)
    const average = level.select(
      here,
      there
        .sub(here)
        .mul(SKY.dustHeight)
        .div(level.select(float(1), climb)),
    )
    return exp(ray.length().mul(average).div(SKY.clear).negate()).oneMinus()
  })()
  const direction = ray.normalize()
  const flat = vec3(direction.x, max(direction.y, 0.02), direction.z).normalize()
  return fog(skyColour(flat), amount) as unknown as Node<'vec4'>
}
