import { MeshLambertNodeMaterial, type Texture } from 'three/webgpu'
import {
  attribute,
  cos,
  float,
  Fn,
  mix,
  positionGeometry,
  normalGeometry,
  positionView,
  select,
  sin,
  smoothstep,
  texture,
  transformNormalToView,
  vec2,
  vec3,
} from 'three/tsl'
import {
  unpackColour,
  type Float,
  type Vec2,
  type Vec3,
  type Vec4,
} from '@/engine/city/look/parts.ts'
import { brakeLight, HEADLIGHT_COLOUR, paintOf, shineOf } from '@/engine/ride/model/bike-look.ts'
import { JOINT, VARIANT_STEP } from './models/vehicle-writer.ts'

/** The groups of four numbers that a corner brings along. See vehicle-writer.ts. */
export const CORNER = {
  tint: 'fleetTint',
  first: 'fleetFirst',
  second: 'fleetSecond',
  joint: 'fleetJoint',
} as const
/** The groups of four numbers that each vehicle brings along. See fleet.ts. */
export const VEHICLE = {
  /** x, height, z and heading. */
  place: 'fleetPlace',
  /** Pitch, lean, metres rolled and the moment of its legs. */
  pose: 'fleetPose',
  /** Paint, second colour, clothes, and size from 0 to 1. */
  colours: 'fleetColours',
  /** Which lamps shine, which variant it is, and its luck from 0 to 1: a low number brings a passenger. */
  state: 'fleetState',
} as const

const group = (name: string): Vec4 => attribute(name, 'vec4') as unknown as Vec4
const number = (name: string): Float => attribute(name, 'float') as unknown as Float

const aroundX = (point: Vec3, angle: Float): Vec3 => {
  const [c, s] = [cos(angle), sin(angle)]
  return vec3(point.x, point.y.mul(c).sub(point.z.mul(s)), point.y.mul(s).add(point.z.mul(c)))
}
const aroundZ = (point: Vec3, angle: Float): Vec3 => {
  const [c, s] = [cos(angle), sin(angle)]
  return vec3(point.x.mul(c).sub(point.y.mul(s)), point.x.mul(s).add(point.y.mul(c)), point.z)
}
const aroundY = (point: Vec3, angle: Float): Vec3 => {
  const [c, s] = [cos(angle), sin(angle)]
  return vec3(point.x.mul(c).add(point.z.mul(s)), point.y, point.z.mul(c).sub(point.x.mul(s)))
}

const isJoint = (joint: Float, kind: number) => joint.sub(kind).abs().lessThan(0.5)

/**
 * One material for every vehicle, so hundreds of them need only a few draw calls. The graphics card turns the wheels,
 * moves the legs and puts every vehicle in its place.
 */
export function createFleetMaterial(signs: Texture): MeshLambertNodeMaterial {
  const material = new MeshLambertNodeMaterial()
  material.name = 'vehicles'
  const [tint, first, second, joint] = [
    group(CORNER.tint),
    group(CORNER.first),
    group(CORNER.second),
    group(CORNER.joint),
  ]
  const [place, pose, colours, state] = [
    group(VEHICLE.place),
    group(VEHICLE.pose),
    group(VEHICLE.colours),
    group(VEHICLE.state),
  ]

  /** 0 for what every variant has, and otherwise the number of the variant plus one. */
  const owner = joint.x.div(VARIANT_STEP).floor()
  const kind = joint.x.sub(owner.mul(VARIANT_STEP))

  /** Wheels turn around their axle. Everything leans and pitches with the vehicle. */
  const turned = (point: Vec3, isPlace: boolean): Vec3 => {
    const axle = vec3(0, joint.y, joint.z)
    const roll = pose.z.div(joint.w.max(0.01)).negate()
    const rolled = isPlace ? aroundX(point.sub(axle), roll).add(axle) : aroundX(point, roll)
    const own = select(isJoint(kind, JOINT.wheel), rolled, point)
    return aroundY(aroundX(aroundZ(own, pose.y.negate()), pose.x), place.w.negate())
  }
  material.positionNode = Fn(() => {
    const swung = positionGeometry
      .add(first.xyz.mul(cos(pose.w)))
      .add(second.xyz.mul(sin(pose.w))) as unknown as Vec3
    const hidden = owner
      .greaterThan(0.5)
      .and(owner.sub(1).sub(state.y).abs().greaterThan(0.5))
      .or(isJoint(kind, JOINT.maybe).and(state.z.greaterThanEqual(joint.y)))
    const corner = turned(select(hidden, vec3(0, 0.4, 0), swung), true).mul(colours.w)
    return corner.add(place.xyz)
  })()
  material.normalNode = transformNormalToView(
    turned(normalGeometry as unknown as Vec3, false).toVarying('fleetNormal'),
  ).normalize()

  const dye = tint.w
  const own = tint.rgb.pow(2.2)
  const dyed = select(
    dye.lessThan(0.5),
    own,
    select(
      dye.lessThan(1.5),
      unpackColour(colours.x),
      select(dye.lessThan(2.5), unpackColour(colours.y), unpackColour(colours.z)),
    ),
  )
  const paint = dyed.toVarying('fleetPaint') as unknown as Vec3
  const gloss = number('gloss').toVarying('fleetGloss') as unknown as Float
  const lamp = number('lamp').toVarying('fleetLamp') as unknown as Float
  const lit = state.x.toVarying('fleetLit') as unknown as Float
  const low = positionGeometry.y.toVarying('fleetLow') as unknown as Float
  const print = vec2(first.w, second.w).toVarying('fleetPrint') as unknown as Vec2
  /** White letters on painted boards, and glowing ones on the boards that say where a bus goes. */
  const writing = Fn(() => {
    const letters = texture(signs, print).r
    return select(print.x.lessThan(0), float(0), letters)
  })().toVar()

  // Somebody who comes too close to the camera would fill the whole screen.
  material.opacityNode = smoothstep(0.7, 1.3, positionView.z.negate())
  material.alphaTest = 0.5
  material.colorNode = mix(paintOf(paint, gloss), vec3(0.86, 0.83, 0.76), writing)
  material.emissiveNode = Fn(() => {
    const isLamp = (kind: number) => lamp.sub(kind).abs().lessThan(0.4)
    const shows = (kind: number): Float =>
      select(lit.sub(kind).abs().lessThan(0.4), float(1), float(0.04))
    const light = select(
      isLamp(1),
      HEADLIGHT_COLOUR,
      select(
        isLamp(2),
        brakeLight(select(lit.sub(1).abs().lessThan(0.4), float(0.45), float(0))),
        select(
          isLamp(3),
          vec3(1.5, 0.02, 0.01).mul(shows(3)),
          select(
            isLamp(4),
            vec3(1.7, 0.62, 0.02).mul(shows(4)),
            select(
              isLamp(5),
              vec3(0.03, 1.25, 0.42).mul(shows(5)),
              select(isLamp(6), vec3(2.2, 1.05, 0.12).mul(writing), vec3(0)),
            ),
          ),
        ),
      ),
    )
    return shineOf(gloss, low).add(light)
  })()
  return material
}
