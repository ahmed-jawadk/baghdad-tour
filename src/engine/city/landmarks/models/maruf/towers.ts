import type { Ring } from '@/engine/city/build/lathe.ts'
import { addFinial } from '../../kit/parts.ts'
import type { Local, Shaper } from '../../kit/shaper.ts'
import { smooth, stone, tiles } from '../../kit/stuff.ts'
import { DOME, MINARET } from './sizes.ts'

const PURPLE = tiles('plain', '#47294f')
const SCALLOPS = tiles('border', '#2a3f86', 0.95)
const BLUE = tiles('curls', '#2a7fc4', 1.9)
const TIP = tiles('plain', '#35a5cf')
const ORANGE = tiles('plain', '#f39a34')
const STONE = stone('#d2c1a0', 0.45)
const PALE = stone('#dccdb0', 0.3)
const BROWN = smooth('#5d3a34')
const ROOF = smooth('#cbb994')
const DARK = smooth('#1f2742')
const HORN = smooth('#e9e7e1')
const IRON = smooth('#2b2c30')

/** Height above its foot and radius of the dome, read from the photo. Its tip is a flat cone. */
const PROFILE: readonly Ring[] = [
  [0, 6.34],
  [0.75, 6.4],
  [1.5, 6.36],
  [2.3, 6.17],
  [3.1, 5.85],
  [3.9, 5.37],
  [4.7, 4.68],
  [5.4, 3.9],
  [6, 3.02],
  [6.5, 2.14],
  [7, 1.18],
  [7.6, 0.02],
]
const SIDES = 48

/** A blue dome with a dark foot, a row of scallops, and orange medallions. The real ones carry writing, ours are plain. */
export function addDome(model: Shaper): void {
  const band = (from: number, to: number, stuff = BLUE, motifs?: number): void =>
    model.turned([0, 0, DOME.foot], PROFILE.slice(from, to + 1), SIDES, stuff, { motifs })
  // Its foot reaches down into the roof, which hangs through a little.
  model.turned(
    [0, 0, DOME.foot - 1.3],
    [
      [0, 6.36],
      [1.3, 6.36],
    ],
    SIDES,
    PURPLE,
  )
  band(0, 1, PURPLE)
  band(1, 2, SCALLOPS, 42)
  band(2, 8, BLUE, 28)
  band(8, 10, PURPLE)
  band(10, 11, TIP)
  const count = 8
  for (let i = 0; i < count; i++) addMedallion(model, ((i + 0.5) / count) * Math.PI * 2)
  addFinial(model, [0, 0, DOME.top - 0.05], 2, IRON)
}

/** The radius of the dome at a height above its foot. */
function radiusAt(up: number): number {
  const next = Math.max(
    1,
    PROFILE.findIndex(([height]) => height >= up),
  )
  const [[low, thick], [high, thin]] = [PROFILE[next - 1] ?? [0, 0], PROFILE[next] ?? [1, 0]]
  return thick + ((thin - thick) * (up - low)) / (high - low)
}

/** An orange shape with a point above and below, lying on the dome. */
function addMedallion(model: Shaper, angle: number): void {
  const [middle, half, high] = [2.95, 0.92, 0.95]
  const place = (aside: number, up: number): Local => {
    const radius = radiusAt(up) + 0.06
    const turned = angle + aside / radius
    return [Math.cos(turned) * radius, -Math.sin(turned) * radius, DOME.foot + up]
  }
  const points = 20
  const edge = Array.from({ length: points }, (_, i) => {
    const turn = (i / points) * Math.PI * 2
    const pointed = 1 + 0.16 * Math.abs(Math.sin(turn)) ** 8
    return place(Math.cos(turn) * half, middle + Math.sin(turn) * high * pointed)
  })
  const heart = place(0, middle)
  edge.forEach((corner, i) => model.face([heart, corner, edge[(i + 1) % points] ?? corner], ORANGE))
}

/** Eight sides of pale stone. Its gallery stands out on slanted stones, below a roof with a dark edge. */
export function addMinaret(model: Shaper, near: Shaper): void {
  const { foot, shaft, collar, gallery, roof, neck, corbel, parapet, open, eaves, tip } = MINARET
  // The numbers are metres from the middle to a side. A corner is a little further away.
  const corner = 1 / Math.cos(Math.PI / 8)
  const part = (stuff: typeof STONE, ...outline: readonly Ring[]): void =>
    model.turned(
      [0, 0, 0],
      outline.map(([up, radius]): Ring => [up, radius * corner]),
      8,
      stuff,
      { facets: true },
    )
  part(STONE, [foot, shaft], [neck - 2.2, shaft])
  part(BROWN, [neck - 2.2, shaft], [neck - 2.1, shaft + 0.14], [neck - 1.9, shaft + 0.14])
  part(STONE, [neck - 1.9, shaft + 0.08], [neck, shaft + 0.08])
  part(BROWN, [neck, shaft], [neck + 0.1, collar + 0.1], [neck + 0.3, collar + 0.1])
  part(STONE, [neck + 0.3, collar], [corbel - 0.25, collar])
  part(BROWN, [corbel - 0.25, collar], [corbel - 0.2, collar + 0.1], [corbel, collar + 0.1])
  part(PALE, [corbel, collar], [parapet - 0.3, gallery], [parapet, gallery + 0.08])
  part(STONE, [parapet, gallery], [open, gallery])
  part(BROWN, [open, gallery], [open + 0.01, gallery - 0.3])
  part(DARK, [open - 0.4, gallery - 1.1], [eaves + 0.1, gallery - 1.1])
  part(ROOF, [eaves, gallery - 1.2], [eaves + 0.01, roof])
  part(BROWN, [eaves, roof], [eaves + 0.25, roof + 0.04])
  part(STONE, [eaves + 0.25, roof], [eaves + 0.85, roof], [eaves + 2, 2.35])
  part(BROWN, [eaves + 2, 2.3], [eaves + 2.15, 2.35])
  part(PALE, [eaves + 2.15, 2.25], [eaves + 2.5, 1.75], [eaves + 3, 1.25])
  addCap(model, eaves + 2.95, tip)
  for (let i = 0; i < 8; i++) {
    const post = ((i + 0.5) / 8) * Math.PI * 2
    const [right, front] = [Math.cos(post + Math.PI / 8), -Math.sin(post + Math.PI / 8)]
    const away = (gallery - 0.15) * corner
    model.rod(
      [right * away, front * away, open - 0.1],
      [right * away, front * away, eaves + 0.1],
      0.09,
      BROWN,
      5,
    )
  }
  addHorns(near, open + 0.72, gallery)
}

/** A round cap with a belly and a small point. */
function addCap(model: Shaper, foot: number, tip: number): void {
  const high = tip - foot
  model.turned(
    [0, 0, foot],
    [
      [0, 1.12],
      [high * 0.16, 1.42],
      [high * 0.34, 1.56],
      [high * 0.52, 1.46],
      [high * 0.72, 1.06],
      [high * 0.88, 0.5],
      [high, 0.05],
    ],
    20,
    PALE,
  )
  addFinial(model, [0, 0, tip - 0.1], 1.3, IRON)
}

/** The loudspeakers around the gallery, which everybody knows from the street. */
function addHorns(near: Shaper, up: number, gallery: number): void {
  const count = 16
  for (let i = 0; i < count; i++) {
    const horn = near.at(0, 0, ((i + 0.5) / count) * Math.PI * 2)
    const away = gallery + 0.1
    const sides = 10
    const ring = (radius: number, front: number): Local[] =>
      Array.from({ length: sides }, (_, k) => {
        const angle = (k / sides) * Math.PI * 2
        return [Math.cos(angle) * radius, front, up + Math.sin(angle) * radius]
      })
    const [mouth, throat] = [ring(0.36, away + 0.32), ring(0.09, away - 0.15)]
    horn.face(mouth, HORN)
    mouth.forEach((a, k) => {
      const next = (k + 1) % sides
      horn.face([a, throat[k] ?? a, throat[next] ?? a, mouth[next] ?? a], HORN)
    })
  }
}
