import { blockOf, outlineOf, standOn, type ModelBuilder } from '../model.ts'
import { addGate, GATE } from './iraq-museum/gate.ts'
import { addGalleries, GALLERIES } from './iraq-museum/galleries.ts'

/** From the gate to ساحة المتحف. */
const SQUARE = [-0.302, -0.953] as const

/** المتحف العراقي by Werner March. The first outline is the Assyrian gate, the second the museum behind it. */
export const buildIraqMuseum: ModelBuilder = (site, parts) => {
  const { main, near, signs } = parts
  const model = standOn(outlineOf(site), SQUARE, main)
  const fine = model.into(near)
  addGate(model, fine)
  const museum = outlineOf(site, 1)
  const courts = (site.shapes[1] ?? []).slice(1).map((court) => model.localRing(court))
  addGalleries(model, fine, model.localRing(museum), courts, signs)
  const { half, deep, tower } = GATE
  const { left, right, back, front, high } = GALLERIES.tower
  return [
    blockOf(model, [-half, -deep, half, deep], -0.5, tower),
    { ring: museum, foot: -0.5, top: GALLERIES.high },
    blockOf(model, [left, back, right, front], GALLERIES.high, high),
  ]
}
