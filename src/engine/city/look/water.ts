import { MeshLambertNodeMaterial, type Texture } from 'three/webgpu'
import {
  cameraPosition,
  color,
  Fn,
  mix,
  positionWorld,
  reflect,
  smoothstep,
  texture,
  vec2,
  vec3,
} from 'three/tsl'
import { SUN } from '@/config/city.ts'
import { shine, time, type Vec2 } from './parts.ts'
import { skyColour, SUN_DIRECTION } from './sky.ts'

/** The Tigris: slow and full of silt, with the sky and the low sun in it. */
export function createWaterMaterial(noise: Texture): MeshLambertNodeMaterial {
  const material = new MeshLambertNodeMaterial()
  material.name = 'water'
  material.colorNode = Fn(() => {
    const place = positionWorld.xz
    const away = cameraPosition.sub(positionWorld)
    const distance = away.length()
    const view = away.div(distance)
    const slope = (metres: number, speed: Vec2): Vec2 =>
      texture(noise, place.add(speed.mul(time)).div(metres)).ba.sub(0.5)
    const waves = slope(61, vec2(0.7, 0.4))
      .mul(0.5)
      .add(slope(19, vec2(-0.5, 0.8)).mul(0.5))
      .add(slope(5.3, vec2(0.6, -0.5)).mul(0.45))
    // Small waves melt together far away, otherwise they would flicker.
    const strength = mix(0.2, 0.05, smoothstep(60, 1500, distance))
    const normal = vec3(waves.x.mul(strength), 1, waves.y.mul(strength)).normalize()

    const mirrored = reflect(view.negate(), normal)
    const upwards = vec3(mirrored.x, mirrored.y.abs().max(0.03), mirrored.z).normalize()
    const edge = view.dot(normal).clamp(0, 1).oneMinus()
    const mirror = edge.pow(5).mul(0.85).add(0.07)
    const sun = vec3(SUN_DIRECTION.x, SUN_DIRECTION.y, SUN_DIRECTION.z)
    const towards = upwards.dot(sun).max(0)
    const glitter = towards.pow(420).mul(5).add(towards.pow(40).mul(0.18))
    shine.assign(skyColour(upwards).mul(mirror).add(color(SUN.colour).mul(glitter)))

    const silt = texture(noise, place.div(vec2(330, 210))).r
    const streaks = texture(noise, place.add(vec2(time.mul(0.3), 0)).div(vec2(90, 47))).r
    return mix(color('#5f6a58'), color('#7d7f66'), silt.mul(0.65).add(streaks.mul(0.35))).mul(0.62)
  })()
  material.emissiveNode = shine
  return material
}
