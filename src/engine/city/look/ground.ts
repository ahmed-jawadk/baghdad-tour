import {
  MeshBasicNodeMaterial,
  MeshLambertNodeMaterial,
  type Texture,
  type TextureNode,
} from 'three/webgpu'
import {
  cameraPosition,
  color,
  float,
  Fn,
  fwidth,
  If,
  mix,
  normalize,
  positionWorld,
  reflect,
  select,
  smoothstep,
  vec2,
  vec3,
} from 'three/tsl'
import { GROUND_COLOURS } from '@/config/city.ts'
import {
  detail,
  isSurface,
  lines,
  patches,
  shine,
  surfaceColour,
  type Float,
  type Vec3,
} from './parts.ts'
import { skyColour } from './sky.ts'
import type { TileMask } from './tile-mask.ts'

/** Dry earth with paler dust, the natural ground of the city. */
const earth = (noise: Texture): Vec3 =>
  Fn(() => {
    const place = positionWorld.xz
    const wide = patches(noise, place, 140)
    const near = patches(noise, place, 17)
    const fine = patches(noise, place, 2.3)
    const dry = smoothstep(0.3, 0.75, wide.r.mul(0.6).add(near.r.mul(0.4)))
    return mix(color(GROUND_COLOURS.land), color(GROUND_COLOURS.landDry), dry)
      .mul(near.g.mul(0.2).add(0.88))
      .mul(fine.g.mul(0.2).add(0.88))
  })()

/** How much of the city is covered by buildings, as a picture with its place in the world. */
export interface BuiltUp {
  readonly picture: TextureNode
  readonly west: number
  readonly north: number
  readonly width: number
  readonly height: number
}

/**
 * The endless plain below everything. Where the far city stands, it takes the colour of streets and yards.
 *
 * It doesn't write its depth. Its corners are 60 km away, where the graphics card rounds to several millimetres, so
 * parks lying a few millimetres above it flickered with every movement. Now whatever is painted later lies on top.
 */
export function createLandMaterial(noise: Texture, builtUp: BuiltUp): MeshLambertNodeMaterial {
  const material = new MeshLambertNodeMaterial()
  material.name = 'land'
  material.depthWrite = false
  material.colorNode = Fn(() => {
    const u = positionWorld.x.sub(builtUp.west).div(builtUp.width)
    const v = positionWorld.z.add(builtUp.north).div(builtUp.height)
    const inside = u.greaterThan(0).and(u.lessThan(1)).and(v.greaterThan(0)).and(v.lessThan(1))
    const cover = builtUp.picture.sample(vec2(u, v)).r
    // Only for the city beyond the last boxes. The picture is too coarse to be seen from close by.
    const away = smoothstep(2500, 6500, positionWorld.sub(cameraPosition).length())
    const town = select(inside, smoothstep(0.08, 0.5, cover), 0).mul(away)
    const speckled = color(GROUND_COLOURS.built).mul(
      patches(noise, positionWorld.xz, 210).g.add(0.5),
    )
    return mix(earth(noise), speckled, town.mul(0.8))
  })()
  return material
}

/** Roads, pavements, parks, squares and ponds. With a mask, it disappears where a detailed tile is shown. */
export function createGroundMaterial(
  noise: Texture,
  mask: TileMask | null,
): MeshLambertNodeMaterial {
  const material = new MeshLambertNodeMaterial()
  material.name = mask ? 'far ground' : 'ground'
  // Far parks and roads are painted in order too, like the plain below them.
  material.depthWrite = mask === null

  const asphalt = Fn(() => {
    const [across, along, width] = [detail.x, detail.y, detail.z]
    const place = positionWorld.xz
    const large = patches(noise, place, 31)
    const fine = patches(noise, place, 1.7)
    const worn = surfaceColour
      .mul(large.r.mul(0.3).add(0.82))
      .mul(fine.g.mul(0.24).add(0.88))
      .toVar()
    // Old repairs: darker patches.
    worn.mulAssign(
      smoothstep(0.7, 0.74, large.g.mul(0.5).add(large.r.mul(0.5)))
        .mul(0.2)
        .oneMinus(),
    )
    If(width.greaterThan(0.1), () => {
      const side = across.abs()
      const half = width.mul(0.5)
      const lanes = width.div(3.5).round().max(1)
      const lane = width.div(lanes)
      // Where another street crosses, the edge of this one has no line and no dust.
      const free = smoothstep(0.75, 0.25, detail.w)
      const dust = smoothstep(half.sub(0.9), half, side).mul(free)
      worn.assign(mix(worn, color(GROUND_COLOURS.landDry), dust.mul(0.42)))
      // Tyres keep two tracks in every lane clean and dark.
      const inLane = across.add(half).div(lane).fract().sub(0.5).abs().mul(lane)
      worn.mulAssign(smoothstep(0.35, 0, inLane.sub(0.85).abs()).mul(0.1).oneMinus())
      const pixel = fwidth(across).max(0.001)
      const paint = (away: Float, thick: number): Float =>
        float(thick / 2)
          .sub(away.abs())
          .div(pixel)
          .add(0.5)
          .clamp(0, 1)
      const edge = paint(side.sub(half.sub(0.4)), 0.14).mul(free)
      const between = across.add(half).div(lane)
      const nearest = between.sub(between.round()).mul(lane)
      const inner = side.lessThan(half.sub(1.2))
      const dash = smoothstep(0, 0.1, along.div(8).fract().sub(0.62))
      const dashes = paint(nearest, 0.15)
        .mul(dash)
        .mul(select(inner, 1, 0))
      const rubbed = smoothstep(0.15, 0.55, fine.r.mul(0.5).add(large.g.mul(0.5)))
      worn.assign(mix(worn, vec3(0.62, 0.59, 0.52), edge.max(dashes).mul(rubbed).mul(0.8)))
    })
    return worn
  })

  const pavement = Fn(() => {
    const place = positionWorld.xz
    const spots = patches(noise, place, 9)
    const joints = lines(place.x, float(0.4), float(0.014)).max(
      lines(place.y, float(0.4), float(0.014)),
    )
    const plain = surfaceColour.mul(spots.r.mul(0.3).add(0.82)).mul(spots.g.mul(0.18).add(0.9))
    return plain.mul(joints.mul(0.25).oneMinus())
  })

  /** Kerb stones of one metre, dirty at the foot where the street touches them. */
  const kerb = Fn(() => {
    const spots = patches(noise, positionWorld.xz, 3.1)
    const joints = lines(detail.y, float(1), float(0.012))
    const foot = smoothstep(0.02, 0.1, positionWorld.y).mul(0.35).add(0.65)
    return surfaceColour.mul(spots.r.mul(0.24).add(0.84)).mul(joints.mul(0.35).oneMinus()).mul(foot)
  })

  const planted = Fn(() => {
    const place = positionWorld.xz
    const large = patches(noise, place, 38)
    const small = patches(noise, place, 5)
    const fine = patches(noise, place, 0.9)
    const colour = surfaceColour
      .mul(large.r.mul(0.5).add(0.72))
      .mul(small.g.mul(0.36).add(0.82))
      .mul(fine.g.mul(0.3).add(0.85))
      .toVar()
    If(isSurface('field'), () => {
      const rows = lines(place.x.mul(0.83).add(place.y.mul(0.56)), float(2.4), float(0.5))
      colour.mulAssign(rows.mul(0.3).oneMinus())
    })
    If(isSurface('sport'), () => {
      const stripe = place.x.add(place.y).div(11).fract().greaterThan(0.5)
      colour.mulAssign(select(stripe, 1.07, 0.95))
    })
    if (mask) {
      // Far parks have no trees, so their crowns are painted on the ground.
      const crowns = smoothstep(0.42, 0.56, patches(noise, place, 47).g)
      return mix(colour.mul(0.8), color('#3d4a26'), crowns.mul(0.85))
    }
    const bare = smoothstep(0.6, 0.86, small.r.mul(0.55).add(large.g.mul(0.45)))
    return mix(colour, color(GROUND_COLOURS.landDry).mul(0.92), bare.mul(0.6))
  })

  material.colorNode = Fn(() => {
    if (mask) mask.isDetailed(positionWorld.xz).discard()
    shine.assign(vec3(0))
    const place = positionWorld.xz
    const result = vec3(0).toVar()
    If(isSurface('asphalt'), () => {
      result.assign(asphalt())
    })
      .ElseIf(isSurface('pavement'), () => {
        result.assign(pavement())
      })
      .ElseIf(isSurface('kerb'), () => {
        result.assign(kerb())
      })
      .ElseIf(isSurface('street'), () => {
        const [spots, fine] = [patches(noise, place, 13), patches(noise, place, 1.9)]
        const worn = surfaceColour.mul(spots.r.mul(0.34).add(0.8)).mul(fine.g.mul(0.26).add(0.87))
        const sandy = smoothstep(0.55, 0.85, spots.g.mul(0.5).add(spots.r.mul(0.5)))
        result.assign(mix(worn, color(GROUND_COLOURS.landDry), sandy.mul(0.4)))
      })
      .ElseIf(isSurface('plaza'), () => {
        const spots = patches(noise, place, 21)
        const joints = lines(place.x, float(0.6), float(0.012)).max(
          lines(place.y, float(0.6), float(0.012)),
        )
        result.assign(
          surfaceColour.mul(spots.r.mul(0.26).add(0.86)).mul(joints.mul(0.22).oneMinus()),
        )
      })
      .ElseIf(isSurface('pond'), () => {
        const view = normalize(cameraPosition.sub(positionWorld))
        const mirror = view.y.oneMinus().pow(4).mul(0.7).add(0.12)
        shine.assign(skyColour(reflect(view.negate(), vec3(0, 1, 0))).mul(mirror))
        result.assign(surfaceColour.mul(0.55))
      })
      .ElseIf(isSurface('dirt'), () => {
        const spots = patches(noise, place, 8)
        result.assign(surfaceColour.mul(spots.r.mul(0.3).add(0.82)).mul(spots.g.mul(0.2).add(0.9)))
      })
      .Else(() => {
        result.assign(planted())
      })
    return result
  })()
  material.emissiveNode = shine
  return material
}

/**
 * Draws nothing, but tells the graphics card that something is already there. The ground is drawn afterwards and
 * leaves this place out, so the river bed and sunken roads below stay visible.
 */
export function createOpeningMaterial(): MeshBasicNodeMaterial {
  const material = new MeshBasicNodeMaterial()
  material.name = 'opening'
  material.colorWrite = false
  material.fog = false
  return material
}
