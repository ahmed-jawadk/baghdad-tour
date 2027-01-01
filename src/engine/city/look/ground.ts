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
import { PROMENADE } from '@/config/promenade.ts'
import {
  chance,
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

/** Length along the street and width across it of one small paving stone. */
const SETT = { long: 0.1, wide: 0.135 } as const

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

  /**
   * A promenade: rows of small setts across the street, and smooth stones along both kerbs. Feet and wheels have
   * polished the setts, so they shine a little when you look along the street.
   */
  const setts = Fn(() => {
    const [across, along, width] = [detail.x, detail.y, detail.z]
    const place = positionWorld.xz
    const large = patches(noise, place, 23)
    const fine = patches(noise, place, 2.1)
    const toKerb = width.mul(0.5).sub(across.abs())
    const smooth = smoothstep(PROMENADE.strip + 0.02, PROMENADE.strip - 0.02, toKerb).mul(
      smoothstep(0.02, 0.04, width),
    )
    const row = along.div(SETT.long).floor()
    const shifted = across
      .div(SETT.wide)
      .add(row.mul(0.5))
      .add(chance(row, float(1), float(3)).mul(0.3))
    const one = chance(shifted.floor().add(500), row, float(7))
    const pixel = fwidth(along).max(fwidth(across))
    const near = smoothstep(0.075, 0.022, pixel)
    // Round stones: bright in the middle and dark in the joints.
    const inX = shifted.fract().sub(0.5).abs().mul(2)
    const inY = along.div(SETT.long).fract().sub(0.5).abs().mul(2)
    const joint = smoothstep(0.7, 1, inX.max(inY))
    const stone = one.mul(0.4).add(0.8).mul(joint.mul(0.46).oneMinus())
    const paved = surfaceColour.mul(mix(float(0.88), stone, near))
    const slab = lines(along, float(0.9), float(0.007)).max(
      lines(toKerb, float(0.55), float(0.006)),
    )
    const flat = color(GROUND_COLOURS.strip)
      .mul(chance(along.div(0.9).floor(), toKerb.div(0.55).floor(), float(4)).mul(0.14).add(0.92))
      .mul(slab.mul(0.42).oneMinus())
    const worn = mix(paved, flat, smooth)
      .mul(large.r.mul(0.24).add(0.87))
      .mul(fine.g.mul(0.16).add(0.92))
    // Water runs along the kerb and leaves its dust there.
    const gutter = smoothstep(0.26, 0.05, toKerb).mul(smoothstep(0.02, 0.04, width))
    const view = normalize(cameraPosition.sub(positionWorld))
    const mirror = view.y
      .oneMinus()
      .pow(5)
      .mul(mix(one.mul(0.2).add(0.08), 0.1, smooth))
    shine.assign(
      skyColour(reflect(view.negate(), vec3(0, 1, 0)))
        .mul(mirror)
        .mul(0.32),
    )
    return worn.mul(gutter.mul(0.3).oneMinus())
  })

  /** Squares of a normal plaza. */
  const squares = (spots: Float): Vec3 => {
    const place = positionWorld.xz
    const joints = lines(place.x, float(0.6), float(0.012)).max(
      lines(place.y, float(0.6), float(0.012)),
    )
    return surfaceColour
      .mul(spots.mul(0.26).add(0.86))
      .mul(joints.mul(0.22).oneMinus()) as unknown as Vec3
  }

  /** A street of shops without cars, such as Al-Mutanabbi: long slabs across it, and dark bands along both sides. */
  const flagstones = Fn(() => {
    const [across, along, width] = [detail.x, detail.y, detail.z]
    const place = positionWorld.xz
    const large = patches(noise, place, 17)
    const fine = patches(noise, place, 2.4)
    const toEdge = width.mul(0.5).sub(across.abs())
    const row = along.div(0.3).floor()
    const shifted = across.add(row.mod(2).mul(0.3)).add(50)
    const one = chance(shifted.div(0.6).floor(), row, float(8))
    const joints = lines(along, float(0.3), float(0.005)).max(
      lines(shifted, float(0.6), float(0.005)),
    )
    const toStripe = along.div(7.2).fract().sub(0.5).abs().mul(7.2)
    const band = smoothstep(0.17, 0.15, toEdge.sub(1.15).abs())
      .max(smoothstep(0.17, 0.15, toStripe).mul(smoothstep(1, 1.02, toEdge)))
      .mul(0.9)
    return mix(color(GROUND_COLOURS.flagstone), color(GROUND_COLOURS.band), band)
      .mul(one.mul(0.2).add(0.88))
      .mul(large.r.mul(0.24).add(0.87))
      .mul(fine.g.mul(0.14).add(0.93))
      .mul(joints.mul(0.36).oneMinus())
  })

  /** Dark slabs beside the promenade, in line with the street. Below the houses on columns it gets darker. */
  const slabs = Fn(() => {
    const [away, along] = [detail.x, detail.y]
    const place = positionWorld.xz
    const spots = patches(noise, place, 7)
    const row = away.div(0.4).floor()
    const shifted = along.add(row.mod(2).mul(0.3))
    const one = chance(shifted.div(0.6).floor(), row, float(5))
    const joints = lines(away, float(0.4), float(0.007)).max(
      lines(shifted, float(0.6), float(0.007)),
    )
    return surfaceColour
      .mul(one.mul(0.2).add(0.88))
      .mul(spots.r.mul(0.24).add(0.86))
      .mul(joints.mul(0.4).oneMinus())
  })

  /** A steel rail with its groove, between two rows of smooth stones. */
  const rail = Fn(() => {
    const [across, along] = [detail.x, detail.y]
    const pixel = fwidth(across).mul(0.75).max(0.002)
    const inside = (from: number, to: number): Float =>
      smoothstep(float(from).sub(pixel), float(from).add(pixel), across).mul(
        smoothstep(float(to).add(pixel), float(to).sub(pixel), across),
      ) as unknown as Float
    const stone = color(GROUND_COLOURS.strip)
      .mul(chance(along.div(0.8).floor(), across.sign(), float(6)).mul(0.16).add(0.86))
      .mul(lines(along, float(0.8), float(0.007)).mul(0.4).oneMinus())
      .mul(patches(noise, positionWorld.xz, 3).r.mul(0.24).add(0.84))
    const steel = inside(-0.034, 0.034)
    const groove = inside(0.034, 0.072)
    const lip = inside(0.072, 0.09)
    const view = normalize(cameraPosition.sub(positionWorld))
    const mirror = view.y.oneMinus().pow(2).mul(0.55).add(0.12)
    const polished = steel.max(lip.mul(0.5))
    shine.assign(
      skyColour(reflect(view.negate(), vec3(0, 1, 0)))
        .mul(mirror)
        .mul(polished)
        .mul(0.5),
    )
    return mix(mix(stone, vec3(0.018), groove), surfaceColour, polished)
  })

  /** Kerb stones of one metre, dirty at the foot where the street touches them. */
  const kerb = Fn(() => {
    const spots = patches(noise, positionWorld.xz, 3.1)
    const joints = lines(detail.y, float(1), float(0.012))
    const foot = smoothstep(0.02, 0.1, positionWorld.y).mul(0.35).add(0.65)
    // Yellow and white in turns. From far away both become one pale colour, otherwise they would flicker.
    const turns = smoothstep(0.5, 0.25, fwidth(detail.y))
    const yellow = mix(float(0.5), select(detail.y.mul(0.5).fract().lessThan(0.5), 1, 0), turns)
    const fresh = mix(color(GROUND_COLOURS.kerbWhite), color(GROUND_COLOURS.kerbYellow), yellow)
    const worn = smoothstep(
      0.62,
      0.9,
      spots.g.mul(0.6).add(patches(noise, positionWorld.xz, 0.7).r.mul(0.5)),
    )
    const coat = select(detail.x.greaterThan(0.5), 1, 0).mul(worn.mul(0.75).oneMinus())
    const stone = mix(surfaceColour, fresh, coat)
    return stone.mul(spots.r.mul(0.24).add(0.84)).mul(joints.mul(0.35).oneMinus()).mul(foot)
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
      .ElseIf(isSurface('setts'), () => {
        result.assign(setts())
      })
      .ElseIf(isSurface('slabs'), () => {
        result.assign(slabs())
      })
      .ElseIf(isSurface('rail'), () => {
        result.assign(rail())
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
        If(detail.z.greaterThan(0.1), () => {
          result.assign(flagstones())
        }).Else(() => {
          result.assign(squares(spots.r))
        })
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
