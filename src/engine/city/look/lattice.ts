import { DoubleSide, MeshLambertNodeMaterial } from 'three/webgpu'
import { float, Fn, fwidth, mix, select, smoothstep } from 'three/tsl'
import { detail, lines, surfaceColour, type Float } from './parts.ts'

/** Metres between two bars, and half of the width of one. */
const DIAMONDS = { every: 0.2, half: 0.021 } as const
const BARS = { every: 0.15, half: 0.016 } as const
/** How much of the light a railing stops when its bars are too fine to see. */
const SHARE = 0.34

/**
 * The open railings of the bridges. Nearby you look through the holes. Further away the pattern turns into an even
 * veil, because bars thinner than a pixel would flicker. It lies over a finished picture, so it hides nothing from the
 * graphics card, and one sheet is enough for both sides of a whole bridge.
 */
export function createLatticeMaterial(): MeshLambertNodeMaterial {
  const material = new MeshLambertNodeMaterial()
  material.name = 'lattice'
  material.side = DoubleSide
  material.transparent = true
  material.depthWrite = false
  material.colorNode = surfaceColour
  material.opacityNode = Fn(() => {
    const [along, up] = [detail.x.add(9), detail.y]
    const crossing = (place: Float): Float =>
      lines(place, float(DIAMONDS.every), float(DIAMONDS.half))
    const diamonds = crossing(along.add(up)).max(crossing(along.sub(up)))
    const bars = lines(along, float(BARS.every), float(BARS.half))
    const isBars = detail.z.greaterThan(0.5)
    const every = select(isBars, float(BARS.every), float(DIAMONDS.every))
    // The same distance at which `lines` fades out.
    const clear = smoothstep(every.mul(0.5), every.mul(0.12), fwidth(along).max(fwidth(up)))
    return mix(float(SHARE), select(isBars, bars, diamonds), clear)
  })()
  return material
}
