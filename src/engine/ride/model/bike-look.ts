import { MeshLambertNodeMaterial } from 'three/webgpu'
import {
  attribute,
  cameraPosition,
  color,
  float,
  Fn,
  mix,
  normalize,
  normalWorld,
  positionGeometry,
  positionWorld,
  reflect,
  select,
  smoothstep,
  uniform,
  vec3,
} from 'three/tsl'
import { GROUND_COLOURS } from '@/config/city.ts'
import type { Float, Vec3, Vec4 } from '@/engine/city/look/parts.ts'
import { skyColour, SUN_DIRECTION } from '@/engine/city/look/sky.ts'

export interface BikeLook {
  readonly material: MeshLambertNodeMaterial
  /** 1 while braking. */
  readonly braking: { value: number }
  /** 1 when the left foot is on the ground. */
  readonly foot: { value: number }
}

/**
 * What a glossy surface mirrors: the sky, the street and the sun, calculated and not photographed. `low` is the height
 * above the street, because it is darker below a vehicle.
 */
export function shineOf(gloss: Float, low: Float): Vec3 {
  const view = normalize(cameraPosition.sub(positionWorld))
  const mirrored = reflect(view.negate(), normalWorld)
  const sun = vec3(SUN_DIRECTION.x, SUN_DIRECTION.y, SUN_DIRECTION.z)
  const street = color(GROUND_COLOURS.asphalt).mul(0.75)
  const horizon = smoothstep(-0.12, 0.1, mirrored.y)
  const around = mix(street, skyColour(vec3(mirrored.x, mirrored.y.max(0), mirrored.z)), horizon)
  // Everything shines more when you look along it.
  const edge = float(1).sub(view.dot(normalWorld).max(0)).pow(4)
  const strength = mix(gloss.pow(2).mul(0.16), float(0.68), smoothstep(0.8, 1, gloss))
  const mirror = around.mul(strength.add(edge.mul(gloss).mul(0.5)))
  const spark = mirrored
    .dot(sun)
    .max(0)
    .pow(mix(float(18), float(420), gloss))
    .mul(gloss.pow(2))
    .mul(2.6)
  return mirror.mul(smoothstep(0.05, 0.75, low).mul(0.45).add(0.55)).add(vec3(spark))
}

/** Chrome has almost no colour of its own. */
export const paintOf = (paint: Vec3, gloss: Float): Vec3 =>
  paint.mul(smoothstep(0.75, 1, gloss).mul(0.72).oneMinus())

export const HEADLIGHT_COLOUR = vec3(1, 0.93, 0.78).mul(1.1)
export const brakeLight = (braking: Float): Vec3 =>
  vec3(1, 0.05, 0.02).mul(braking.mul(2.4).add(0.12))

/**
 * Paint, chrome, rubber and cloth in one material. Every corner brings its colour and how glossy it is.
 * Glossy parts mirror the sky and the street, calculated and not photographed, so they always match the city.
 */
export function createBikeLook(): BikeLook {
  const material = new MeshLambertNodeMaterial()
  material.name = 'motorcycle'
  const [braking, foot] = [uniform(0), uniform(0)]
  const tint = attribute('tint', 'vec4') as unknown as Vec4
  const lamp = attribute('lamp', 'float').toVarying('bikeLamp') as unknown as Float
  const rest = attribute('rest', 'vec3') as unknown as Vec3
  const paint = tint.rgb.pow(2.2).toVarying('bikePaint') as unknown as Vec3
  const gloss = tint.a.toVarying('bikeGloss') as unknown as Float
  const low = positionGeometry.y.toVarying('bikeLow')

  material.positionNode = positionGeometry.add(rest.mul(foot))
  material.colorNode = paintOf(paint, gloss)

  material.emissiveNode = Fn(() => {
    const light = select(
      lamp.greaterThan(1.5),
      brakeLight(braking),
      select(lamp.greaterThan(0.5), HEADLIGHT_COLOUR, vec3(0)),
    )
    return shineOf(gloss, low).add(light)
  })()
  return { material, braking, foot }
}
