import { MeshLambertNodeMaterial, type Texture } from 'three/webgpu'
import {
  attribute,
  color,
  cos,
  float,
  Fn,
  fwidth,
  ivec2,
  mix,
  modelWorldMatrix,
  normalGeometry,
  normalWorld,
  positionGeometry,
  positionWorld,
  select,
  sin,
  smoothstep,
  textureLoad,
  transformNormalToView,
  vec2,
  vec3,
  vec4,
} from 'three/tsl'
import { FACADE } from '@/config/city.ts'
import { CHUNK_SIZE, TILES_PER_CHUNK } from '@/shared/far.ts'
import { TILE_SIZE } from '@/shared/tile.ts'
import {
  patches,
  rectangle,
  unpackColour,
  wrapped,
  type Float,
  type Vec3,
  type Vec4,
} from './parts.ts'
import type { TileMask } from './tile-mask.ts'

/** Names of the two groups of four numbers that every box brings along. */
export const BOX_PLACE = 'boxPlace'
export const BOX_SHAPE = 'boxShape'
const place = attribute(BOX_PLACE, 'vec4') as unknown as Vec4
const shape = attribute(BOX_SHAPE, 'vec4') as unknown as Vec4

/** Turns a point or direction around the up axis. The angle runs anticlockwise from east, seen from above. */
const turned = Fn(([point, angle]: [Vec3, Float]) => {
  const [c, s] = [cos(angle), sin(angle)]
  return vec3(point.x.mul(c).add(point.z.mul(s)), point.y, point.z.mul(c).sub(point.x.mul(s)))
})

const turnNormal = (angle: Float): Vec3 =>
  transformNormalToView(turned(normalGeometry, angle).toVarying('boxNormal')).normalize()

/** Small things: water tanks, stair rooms, balconies, awnings and bridge piers. */
export function createBoxMaterial(noise: Texture): MeshLambertNodeMaterial {
  const material = new MeshLambertNodeMaterial()
  material.name = 'boxes'
  const [bottom, height, angle, packed] = [shape.x, shape.y, shape.z, shape.w]
  const size = vec3(place.z, height, place.w)
  material.positionNode = turned(positionGeometry.mul(size), angle).add(
    vec3(place.x, bottom, place.y),
  )
  material.normalNode = turnNormal(angle)
  const colour = unpackColour(packed).toVarying('boxColour')
  material.colorNode = Fn(() => {
    const spots = patches(noise, wrapped(normalWorld.y), 2.7)
    return colour.mul(spots.r.mul(0.3).add(0.82)).mul(spots.g.mul(0.2).add(0.9))
  })()
  return material
}

/**
 * The far city. Boxes in a tile whose detailed version is on screen shrink to nothing.
 * The mask tells the graphics card which tiles that are, so no list has to be rebuilt.
 */
export function createFarMaterial(
  noise: Texture,
  mask: TileMask,
  palette: Texture,
): MeshLambertNodeMaterial {
  const material = new MeshLambertNodeMaterial()
  material.name = 'far city'
  const [height, angle, tile, look] = [shape.x, shape.y, shape.z, shape.w]
  const size = vec3(place.z, height, place.w)

  material.positionNode = Fn(() => {
    const row = tile.div(TILES_PER_CHUNK).floor()
    const column = tile.sub(row.mul(TILES_PER_CHUNK))
    const middle = vec4(column.add(0.5).mul(TILE_SIZE), 0, row.add(0.5).mul(-TILE_SIZE), 1)
    const hidden = mask.isDetailed(modelWorldMatrix.mul(middle).xz)
    const corner = turned(positionGeometry.mul(size), angle).add(vec3(place.x, 0, place.y))
    return select(hidden, vec3(CHUNK_SIZE / 2, -50, -CHUNK_SIZE / 2), corner)
  })()
  material.normalNode = turnNormal(angle)

  const paint = (index: Float, line: number): Vec3 =>
    textureLoad(palette, ivec2(index.toInt(), line)).rgb
  const roofColour = paint(look.div(16).floor(), 0).toVarying('farRoof')
  const wallColour = paint(look.mod(16), 1).toVarying('farWall')
  const own = place.x.add(place.y).toVarying('farOwn')
  const upwards = normalGeometry.y.toVarying('farUp')
  const along = select(
    normalGeometry.x.abs().greaterThan(0.5),
    positionGeometry.z.mul(size.z),
    positionGeometry.x.mul(size.x),
  ).toVarying('farAlong')
  const up = positionGeometry.y.mul(height).toVarying('farHeight')

  material.colorNode = Fn(() => {
    const spots = patches(noise, positionWorld.xz.add(own), 23)
    const roof = roofColour.mul(spots.r.mul(0.5).add(0.68))
    // Windows as they look from far away: soft dark spots in every storey.
    const pixel = vec2(fwidth(along), fwidth(up))
    const spot = vec2(
      along.div(FACADE.bays.house).fract().sub(0.5).mul(FACADE.bays.house),
      up.div(FACADE.floor).fract().sub(0.5).mul(FACADE.floor),
    )
    const window = rectangle(spot, vec2(0.75, 0.75), pixel)
    const flat = smoothstep(1.4, 3.2, pixel.x.max(pixel.y))
    const dark = mix(window.mul(0.72), float(0.16), flat)
    const wall = mix(wallColour.mul(0.92), color('#2c2b2a'), dark)
    return select(upwards.greaterThan(0.5), roof, wall)
  })()
  return material
}
