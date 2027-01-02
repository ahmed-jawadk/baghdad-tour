import type { Ring } from '@/engine/city/build/lathe.ts'
import { rgb } from '@/engine/city/build/mesh-writer.ts'
import { Shaper } from '../kit/shaper.ts'
import { bronze, polished, smooth, tiles, type Stuff } from '../kit/stuff.ts'
import { addJet } from '../kit/water-jets.ts'
import { extentOf, outlineOf, roundOf, type ModelBuilder } from '../model.ts'

/** Copper that has darkened in the rain, a little different on every jar. */
const JARS: readonly Stuff[] = ['#6e4527', '#7a4f2e', '#613b22', '#845a36'].map((hex) => ({
  ...bronze,
  colour: rgb(hex),
}))
const MOUTH = smooth('#1d120c')
const RIM = smooth('#37383a')
const POOL = tiles('plain', '#3aa5d0', 0.3)
const WATER = polished('#4f9fb8')

/** Metres. 6 m high in Wikipedia, and every other size from the photo of 2018. */
const HIGH = 1.62
/** Height and radius of one jar: a narrow foot, a round belly, a slim neck and a wide lip. */
const JAR: readonly Ring[] = [
  [0, 0.15],
  [0.12, 0.2],
  [0.4, 0.285],
  [0.72, 0.31],
  [1, 0.265],
  [1.2, 0.18],
  [1.34, 0.145],
  [1.48, 0.15],
  [1.6, 0.21],
  [HIGH, 0.215],
  [HIGH, 0.15],
  [1.5, 0.02],
]
/** From below to the top: how many stand in a circle, how far from the middle, and the height of their feet. */
const TIERS = [
  { count: 7, away: 0.6, foot: 0.72 },
  { count: 3, away: 0.27, foot: 1.35 },
  { count: 5, away: 0.47, foot: 2.14 },
  { count: 3, away: 0.25, foot: 2.75 },
  { count: 4, away: 0.33, foot: 3.45 },
  { count: 1, away: 0, foot: 4.72 },
] as const

/** نصب الجرار by ميران السعدي, in the middle of ساحة المتحف. */
export const buildJars: ModelBuilder = (site, { main, lattice }) => {
  const model = new Shaper(main, site.x, site.y, 0)
  const spray = model.into(lattice)
  const pool = extentOf(model.localRing(outlineOf(site))).wide / 2
  addPool(model, pool)
  addLying(model)
  TIERS.forEach(({ count, away, foot }, tier) => {
    for (let i = 0; i < count; i++) {
      const angle = ((i + (tier % 2) / 2) / count) * Math.PI * 2
      const stuff = JARS[(i * 3 + tier) % JARS.length] ?? bronze
      model.turned([Math.cos(angle) * away, -Math.sin(angle) * away, foot], JAR, 14, stuff)
    }
  })
  for (let i = 0; i < 8; i++) {
    const angle = ((i + 0.5) / 8) * Math.PI * 2
    addJet(spray, [Math.cos(angle) * 3.2, Math.sin(angle) * 3.2, 0.3], 0.9)
  }
  return [roundOf(model, [0, 0], pool, -0.5, 0.5), roundOf(model, [0, 0], 1.9, 0.5, 6.3)]
}

function addPool(model: Shaper, radius: number): void {
  const around = (outline: readonly Ring[], stuff: Stuff): void =>
    model.turned([0, 0, 0], outline, 48, stuff)
  around(
    [
      [-0.2, radius],
      [0.42, radius],
      [0.46, radius - 0.06],
      [0.46, radius - 0.95],
    ],
    RIM,
  )
  around(
    [
      [0.46, radius - 0.95],
      [0.1, radius - 1],
    ],
    POOL,
  )
  around(
    [
      [0.24, radius - 0.94],
      [0.241, 0.02],
    ],
    WATER,
  )
  // A low island carries the jars.
  around(
    [
      [0.2, 2],
      [0.34, 1.95],
      [0.35, 0.02],
    ],
    POOL,
  )
}

/** Seven jars lie around the foot with their dark mouths outwards. */
function addLying(model: Shaper): void {
  const lying = 7
  for (let i = 0; i < lying; i++) {
    const jar = model.at(0, 0, ((i + 0.5) / lying) * Math.PI * 2)
    const stuff = JARS[i % JARS.length] ?? bronze
    const axis = 0.62
    for (let k = 0; k + 2 < JAR.length - 1; k++) {
      const [[a, thick], [b, thin]] = [JAR[k], JAR[k + 1]] as [Ring, Ring]
      if (b - a < 0.001) continue
      jar.rod([0.15 + a * 0.95, 0, axis], [0.15 + b * 0.95, 0, axis], thick, stuff, 12, thin)
    }
    const end = 0.15 + 1.6 * 0.95
    jar.rod([end - 0.03, 0, axis], [end, 0, axis], 0.19, MOUTH, 12, 0.005)
  }
}
