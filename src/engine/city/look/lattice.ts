import { DoubleSide, MeshLambertNodeMaterial, type Node } from 'three/webgpu'
import { float, Fn, fwidth, mix, select, smoothstep } from 'three/tsl'
import { LATTICES, type Lattice } from '../build/lattices.ts'
import { chance, detail, lines, surfaceColour, time, type Float } from './parts.ts'

/** Metres between two bars, and half of the width of one. */
const DIAMONDS = { every: 0.2, half: 0.021 } as const
const BARS = { every: 0.15, half: 0.016 } as const
/** How far a lacing bar runs along its beam while it crosses it once, as a share of the width of the beam. */
const LACING = { run: 0.75, half: 0.028 } as const
/** How much of the light a railing stops when its bars are too fine to see. */
const SHARE = 0.34
/** Drops in a fountain: how wide and how long one is in metres, and how many of them pass in a second. */
const SPRAY = { wide: 0.09, long: 0.34, pace: 11 } as const

/**
 * The open railings of the bridges, and the laced beams of جسر الصرافية. Nearby you look through the holes. Further away the pattern turns into an even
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
    // From one edge of the beam to the other and back again, in metres across it.
    const wide = detail.w.max(0.05)
    const run = wide.mul(LACING.run)
    const zigzag = detail.x.div(run.mul(2)).fract().mul(2).sub(1).abs().mul(wide)
    const steep = Math.hypot(1, 1 / LACING.run)
    const pixel = fwidth(detail.x).max(fwidth(detail.y))
    const lacing = smoothstep(
      float(LACING.half).add(pixel),
      float(LACING.half),
      detail.y.sub(zigzag).abs().div(steep),
    )
    const is = (kind: Lattice): Node<'bool'> =>
      detail.z.round().equal(LATTICES.indexOf(kind)) as unknown as Node<'bool'>
    const pick = (ofLacing: Float, ofBars: Float, ofDiamonds: Float): Float =>
      select(is('lacing'), ofLacing, select(is('bars'), ofBars, ofDiamonds))
    const every = pick(run, float(BARS.every), float(DIAMONDS.every))
    // The same distance at which `lines` fades out.
    const clear = smoothstep(every.mul(0.5), every.mul(0.12), fwidth(along).max(fwidth(up)))
    const open = mix(float(SHARE), pick(lacing, bars, diamonds), clear)
    // Every thread of the water has its own rhythm. It is dense where it leaves the pipe and turns into mist at its end.
    const thread = detail.x.add(50).div(SPRAY.wide).floor()
    const own = chance(thread, float(3), float(1))
    const drop = detail.y.div(SPRAY.long).sub(time.mul(SPRAY.pace)).add(own.mul(9)).floor()
    const wet = chance(thread, drop.mod(64).abs(), float(2))
    const share = detail.w.clamp(0, 1)
    const spray = wet
      .mul(0.55)
      .add(0.35)
      .mul(mix(float(0.95), float(0.4), share))
    return select(is('spray'), spray, open)
  })()
  return material
}
