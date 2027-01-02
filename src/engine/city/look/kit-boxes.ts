import { MeshLambertNodeMaterial, type Texture } from 'three/webgpu'
import {
  attribute,
  float,
  Fn,
  fwidth,
  If,
  mix,
  normalGeometry,
  normalWorld,
  positionGeometry,
  screenCoordinate,
  select,
  smoothstep,
  step,
  texture,
  vec2,
  vec3,
} from 'three/tsl'
import { FINISHES, THIN_BRICKS, type Finish } from '../build/box-writer.ts'
import { BOX_MORE, place, shape, turned, turnNormal } from './boxes.ts'
import {
  lines,
  patches,
  shine,
  unpackColour,
  wrapped,
  type Float,
  type Vec3,
  type Vec4,
} from './parts.ts'
import { LAMP_LIGHT } from './facade.ts'
import { BADGE_COLUMNS, BADGE_TOP, SHEET, SIGN_COLUMNS } from './sign-layout.ts'

/** Puts a box in its place and tells the shader where on it a pixel lies. */
function placeBox(material: MeshLambertNodeMaterial) {
  const more = attribute(BOX_MORE, 'vec4') as unknown as Vec4
  const [bottom, height, angle] = [shape.x, shape.y, shape.z]
  const size = vec3(place.z, height, place.w)
  const point = positionGeometry.mul(size)
  const leaning = vec3(point.x, point.y.sub(positionGeometry.z.mul(more.y)), point.z)
  material.positionNode = turned(leaning, angle).add(vec3(place.x, bottom, place.y))
  material.normalNode = turnNormal(angle)
  const at = point.toVarying('boxPoint')
  const face = normalGeometry.toVarying('boxFace')
  const extent = size.toVarying('boxSize')
  const onSide = face.x.abs().greaterThan(0.5)
  return {
    more,
    face,
    extent,
    colour: unpackColour(shape.w).toVarying('boxColour'),
    /** Metres along the side that you look at, and up on it. On the top, up means towards the front. */
    along: select(onSide, at.z, at.x) as unknown as Float,
    up: select(face.y.abs().greaterThan(0.5), at.z, at.y) as unknown as Float,
    width: select(onSide, extent.z, extent.x) as unknown as Float,
    upright: face.y.abs().lessThan(0.5),
  }
}

/**
 * Everything small on and around houses, drawn as boxes: balconies, signs, awnings, gates, garden walls, water tanks
 * and bridge piers. One material for all of them means one order to the graphics card for each tile.
 */
export function createKitMaterial(noise: Texture, signs: Texture): MeshLambertNodeMaterial {
  const material = new MeshLambertNodeMaterial()
  material.name = 'kit'
  const { more, face, extent, colour, along, up, width, upright } = placeBox(material)
  const accent = unpackColour(more.w).toVarying('boxAccent')
  const finish = more.x.toVarying('boxFinish')
  const picture = more.z.toVarying('boxPicture')
  const is = (name: Finish) => finish.round().equal(FINISHES.indexOf(name))

  /** The writing: where the name is, and where the frame and the smaller line are. */
  const writing = Fn(() => {
    const badge = is('badge')
    // Seen from outside, the front reads to the right along the box and the back the other way round.
    const u = along.mul(face.z.sign()).div(width).add(0.5)
    const v = up.div(extent.y).oneMinus()
    const number = picture.round()
    const columns = select(badge, float(BADGE_COLUMNS), float(SIGN_COLUMNS))
    const cell = select(
      badge,
      vec2(SHEET.badge, SHEET.badge),
      vec2(SHEET.sign.width, SHEET.sign.height),
    )
    const row = number.div(columns).floor()
    const corner = vec2(number.sub(row.mul(columns)), row)
      .add(vec2(u, v))
      .mul(cell)
    const pixel = corner
      .add(vec2(0, select(badge, float(BADGE_TOP), float(0))))
      .div(vec2(SHEET.width, SHEET.height))
    const seen = select(badge, face.z.abs(), face.z).greaterThan(0.5)
    return texture(signs, pixel).rg.mul(select(seen, 1, 0))
  })

  const gate = Fn(() => {
    const y = up.sub(extent.y.mul(0.5))
    const [halfWide, halfHigh] = [width.mul(0.5), extent.y.mul(0.5)]
    const rim = smoothstep(0.07, 0.05, halfWide.sub(along.abs()).min(halfHigh.sub(y.abs())))
    const split = smoothstep(0.03, 0.015, along.abs()).mul(select(width.greaterThan(1.8), 1, 0))
    const folds = lines(along, float(0.16), float(0.02))
    const band = smoothstep(0.03, 0.015, up.sub(extent.y.mul(0.68)).abs())
    // Rings in the upper part, a common ornament of the blacksmiths.
    const cell = vec2(along.div(0.32).fract().sub(0.5).mul(0.32), up.sub(extent.y.mul(0.84)))
    const ring = smoothstep(0.022, 0.01, cell.length().sub(0.11).abs())
    const ornament = select(
      picture.greaterThan(0.4),
      ring,
      lines(along.add(up), float(0.2), float(0.02)),
    )
    const upper = smoothstep(0.7, 0.71, up.div(extent.y))
    const plain = colour.mul(folds.mul(0.45).oneMinus())
    const trimmed = mix(plain, accent, band.max(rim.mul(0.6)).max(ornament.mul(upper)))
    return mix(trimmed, colour.mul(0.25), split)
  })

  /** The cover of a book: a frame, a title and a picture. All of it is made of a few rectangles. */
  const cover = Fn(() => {
    const [x, y] = [along.div(width), up.div(extent.z)]
    const pixel = fwidth(along).add(fwidth(up)).mul(5)
    const near = smoothstep(0.55, 0.2, pixel)
    const inside = (from: Float, to: Float, wide: number): Float =>
      smoothstep(from.sub(0.01), from.add(0.01), y)
        .mul(smoothstep(to.add(0.01), to.sub(0.01), y))
        .mul(smoothstep(wide + 0.015, wide - 0.015, x.abs())) as unknown as Float
    const top = picture.mul(0.2).add(-0.38)
    const title = inside(top, top.add(0.09), 0.3).max(inside(top.add(0.13), top.add(0.17), 0.2))
    const image = inside(float(0.02), float(0.34), 0.3).mul(select(picture.greaterThan(0.45), 1, 0))
    const drawn = mix(colour, accent, title.max(image.mul(0.55)))
    return mix(mix(colour, accent, 0.18), drawn, near)
  })

  material.colorNode = Fn(() => {
    shine.assign(vec3(0))
    const spots = patches(noise, wrapped(normalWorld.y), 2.7)
    const paint = colour.toVar()
    If(is('sign').or(is('badge')), () => {
      const ink = writing()
      const letters = smoothstep(0.32, 0.62, ink.x)
      const around = smoothstep(0.32, 0.62, ink.y)
      paint.assign(mix(mix(paint, mix(accent, paint, 0.25), around), accent, letters))
    })
      .ElseIf(is('wood'), () => {
        const boards = lines(along.add(picture), float(0.16), float(0.008))
        paint.mulAssign(boards.mul(0.4).oneMinus())
      })
      .ElseIf(is('slats'), () => {
        const gaps = lines(along.add(9), float(0.052), float(0.009))
        paint.mulAssign(gaps.mul(0.72).oneMinus())
      })
      .ElseIf(is('glow'), () => {
        shine.assign(paint.mul(LAMP_LIGHT))
      })
      .ElseIf(is('book').and(face.y.greaterThan(0.5)), () => {
        paint.assign(cover())
      })
      .ElseIf(is('cloth'), () => {
        const striped = smoothstep(-0.02, 0.02, along.div(0.62).fract().sub(0.5).abs().sub(0.25))
        const fine = smoothstep(0.3, 0.1, fwidth(along))
        paint.assign(mix(paint, accent, mix(float(0.5), striped, fine)))
      })
      .ElseIf(is('gate').and(upright), () => {
        paint.assign(gate())
      })
      .ElseIf(is('masonry').and(upright), () => {
        // Large blocks, or thin Baghdad bricks when its number says so.
        const high = select(picture.greaterThan(THIN_BRICKS - 0.5), float(0.085), float(0.3))
        const row = up.add(1).div(high).floor()
        const joints = lines(up.add(1), high, float(0.007)).max(
          lines(along.add(row.mod(2).mul(high)).add(9), high.mul(2), float(0.007)),
        )
        paint.mulAssign(joints.mul(select(picture.greaterThan(0.35), 0.4, 0)).oneMinus())
        // Dust and damp from the street.
        paint.mulAssign(smoothstep(0.1, 1.1, up).mul(0.24).add(0.76))
      })
    return paint.mul(spots.r.mul(0.3).add(0.82)).mul(spots.g.mul(0.2).add(0.9)) as Vec3
  })()
  material.emissiveNode = shine

  return material
}

/** Metres of one square in a panel of متنزه الزوراء, half of a bar, and half of the small square inside. */
const SQUARES = { every: 0.27, bar: 0.017, inner: 0.062 } as const

/**
 * Iron bars between two rails, with a row of rings below the upper one. The gaps are really empty.
 * Such a material is slow, because the graphics card can't know what a box hides before it has painted it.
 */
export function createRailingMaterial(): MeshLambertNodeMaterial {
  const material = new MeshLambertNodeMaterial()
  material.name = 'railings'
  const { more, extent, colour, along, up, width } = placeBox(material)
  const finish = more.x.toVarying('boxFinish')
  material.colorNode = colour
  /** A grid of bars with a small square in every second opening, and a frame around it. */
  const squares = Fn(() => {
    const [u, v] = [along.add(width.mul(0.5)), up].map((n) => n.div(SQUARES.every)) as [
      Float,
      Float,
    ]
    const beside = (place: Float): Float =>
      place.fract().sub(0.5).abs().oneMinus().sub(0.5).mul(SQUARES.every) as unknown as Float
    const grid = step(beside(u).min(beside(v)), SQUARES.bar)
    const inside = vec2(u.fract().sub(0.5), v.fract().sub(0.5)).abs().mul(SQUARES.every)
    const second = step(0.5, u.floor().add(v.floor()).mod(2))
    const small = step(inside.x.max(inside.y), SQUARES.inner).mul(second)
    const edge = width.mul(0.5).sub(along.abs()).min(up).min(extent.y.sub(up))
    const frame = step(edge, 0.05)
    // Further away every second pixel stays open, because bars thinner than a pixel would flicker.
    const pixel = fwidth(along).max(fwidth(up))
    const veil = screenCoordinate.x.add(screenCoordinate.y).floor().mod(2)
    return select(pixel.lessThan(SQUARES.every * 0.16), grid.max(small).max(frame), veil)
  })
  material.opacityNode = Fn(() => {
    const rails = smoothstep(0.05, 0.03, up).max(smoothstep(0.06, 0.04, extent.y.sub(up)))
    const bars = lines(along.add(9), float(0.12), float(0.012))
    const cell = vec2(
      along.add(9.06).div(0.12).fract().sub(0.5).mul(0.12),
      up.sub(extent.y).add(0.14),
    )
    const rings = smoothstep(0.014, 0.006, cell.length().sub(0.046).abs())
    const top = smoothstep(0.02, 0, up.sub(extent.y).add(0.2).abs())
    // Further away, a rail is thinner than a pixel and would break into dashes.
    const near = smoothstep(0.1, 0.06, fwidth(up))
    const bar = rails.max(bars).max(rings).max(top).mul(near)
    return select(finish.round().equal(FINISHES.indexOf('squares')), squares(), bar)
  })()
  material.alphaTest = 0.4
  return material
}
