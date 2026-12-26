import { float, Fn, fwidth, mix, smoothstep, vec3 } from 'three/tsl'
import { chance, lines, type Float, type Vec3 } from './parts.ts'

/** Bricks of 24 × 7.5 cm with pale joints. From further away only a warm, uneven wall is left. */
export const brickwork = Fn(([along, up, colour]: [Float, Float, Vec3]) => {
  const row = up.div(0.075).floor()
  const shifted = along.add(row.mod(2).mul(0.12))
  const one = chance(shifted.div(0.24).floor(), row, float(3))
  const joints = lines(up, float(0.075), float(0.008)).max(
    lines(shifted, float(0.24), float(0.008)),
  )
  const near = smoothstep(0.09, 0.02, fwidth(up))
  const brick = colour.mul(mix(float(1), one.mul(0.3).add(0.84), near))
  return mix(brick, vec3(0.6, 0.53, 0.42), joints.mul(0.45))
})

/** Thin slabs of limestone (حلان) on the front of modern houses, each a little lighter or darker than the next. */
export const stonework = Fn(([along, up, colour]: [Float, Float, Vec3]) => {
  const row = up.div(0.3).floor()
  const shifted = along.add(row.mod(2).mul(0.3))
  const one = chance(shifted.div(0.6).floor(), row, float(9))
  const joints = lines(up, float(0.3), float(0.006)).max(lines(shifted, float(0.6), float(0.006)))
  const near = smoothstep(0.3, 0.08, fwidth(up))
  const slab = colour.mul(mix(float(1), one.mul(0.16).add(0.92), near))
  return mix(slab, colour.mul(0.55), joints.mul(0.5))
})
