import { BoxWriter } from '@/engine/city/build/box-writer.ts'
import { buffersOf, MeshWriter, type MeshData } from '@/engine/city/build/mesh-writer.ts'
import { footprintsOf, type Footprints } from '@/engine/city/build/footprints.ts'
import { ROAD_STRIDE, WALL_STRIDE, type RideData } from '@/engine/ride/ride-data.ts'
import { buffersOfGrid, buildGrid } from '@/engine/ride/segment-grid.ts'
import { reachOf, type LandmarkSite } from '@/shared/landmarks.ts'
import { at } from '@/shared/outline.ts'
import type { ModelBuilder, Mural, Solid, Statues } from './model.ts'
import { buildAbboud } from './models/abboud.ts'
import { buildAbbasidPalace } from './models/abbasid-palace.ts'
import { buildAbuHanifa, buildAdhamiyaClock } from './models/abu-hanifa.ts'
import { buildAhmadiya } from './models/ahmadiya.ts'
import { buildAsifiya } from './models/asifiya.ts'
import { buildAzbak } from './models/azbak.ts'
import { buildBaghdadTower } from './models/baghdad-tower.ts'
import { buildBabWastani } from './models/bab-wastani.ts'
import { buildBunnieh } from './models/bunnieh.ts'
import { buildCentralBank } from './models/central-bank.ts'
import { buildEagles } from './models/eagles.ts'
import { buildFreedom } from './models/freedom.ts'
import { buildHaydarKhana } from './models/haydar-khana.ts'
import { buildIraqMuseum } from './models/iraq-museum.ts'
import { buildJars } from './models/jars.ts'
import { buildJumhuriyaArch } from './models/jumhuriya-arch.ts'
import { buildKadhimiya } from './models/kadhimiya.ts'
import { buildKahramana } from './models/kahramana.ts'
import { buildKhilaniMosque } from './models/khilani-mosque.ts'
import { buildKhulafa } from './models/khulafa.ts'
import { buildMarjanBuilding } from './models/marjan-building.ts'
import { buildMaruf } from './models/maruf.ts'
import { buildMurjan } from './models/murjan.ts'
import { buildMuradiya } from './models/muradiya.ts'
import { buildMustansiriya } from './models/mustansiriya.ts'
import { buildMutanabbi } from './models/mutanabbi.ts'
import { buildMutanabbiLanding } from './models/mutanabbi-landing.ts'
import { buildNawbakhti } from './models/nawbakhti.ts'
import { buildQadiriya } from './models/qadiriya.ts'
import { buildQishla } from './models/qishla.ts'
import { buildQishlaClock } from './models/qishla-clock.ts'
import { buildRusafi } from './models/rusafi.ts'
import { buildSadoun } from './models/sadoun.ts'
import { buildSarai } from './models/sarai.ts'
import { buildSavingCulture } from './models/saving-culture.ts'
import {
  buildAhrarBridge,
  buildAimmaBridge,
  buildJumhuriyaBridge,
  buildShuhadaBridge,
} from './models/river-bridges.ts'
import { buildSarafiyaBridge } from './models/sarafiya-bridge.ts'
import { buildShabandar } from './models/shabandar.ts'
import { buildShaheed } from './models/shaheed.ts'
import { buildShahrazad } from './models/shahrazad.ts'
import { buildStation } from './models/station.ts'
import { buildSuhrawardi } from './models/suhrawardi.ts'
import { buildSuspensionBridge } from './models/suspension-bridge.ts'
import { buildWazir } from './models/wazir.ts'
import { buildZahawi } from './models/zahawi.ts'
import { buildZawraaGate } from './models/zawraa-gate.ts'
import { buildZubayda } from './models/zubayda.ts'
import { buildArmenianChurch } from './models/armenian-church.ts'
import { buildFirdos } from './models/firdos.ts'
import { buildIndustries } from './models/industries.ts'
import { buildIshtar } from './models/ishtar.ts'
import { buildKhilani } from './models/khilani.ts'
import { buildLatinChurch } from './models/latin-church.ts'
import { buildNationalTheatre } from './models/national-theatre.ts'
import { buildPalestine } from './models/palestine.ts'
import { buildRamadanMosque } from './models/ramadan-mosque.ts'

/** Every place in data/reference/landmarks.json has its model here. */
export const MODELS: Readonly<Record<string, ModelBuilder>> = {
  freedom: buildFreedom,
  'haydar-khana': buildHaydarKhana,
  khulafa: buildKhulafa,
  'baghdad-tower': buildBaghdadTower,
  kahramana: buildKahramana,
  mustansiriya: buildMustansiriya,
  shabandar: buildShabandar,
  shaheed: buildShaheed,
  kadhimiya: buildKadhimiya,
  'abu-hanifa': buildAbuHanifa,
  'adhamiya-clock': buildAdhamiyaClock,
  murjan: buildMurjan,
  qishla: buildQishla,
  'qishla-clock': buildQishlaClock,
  mutanabbi: buildMutanabbi,
  'mutanabbi-landing': buildMutanabbiLanding,
  rusafi: buildRusafi,
  'abbasid-palace': buildAbbasidPalace,
  'jumhuriya-arch': buildJumhuriyaArch,
  'suspension-bridge': buildSuspensionBridge,
  'saving-culture': buildSavingCulture,
  shahrazad: buildShahrazad,
  sadoun: buildSadoun,
  'jumhuriya-bridge': buildJumhuriyaBridge,
  'ahrar-bridge': buildAhrarBridge,
  'shuhada-bridge': buildShuhadaBridge,
  'aimma-bridge': buildAimmaBridge,
  'sarafiya-bridge': buildSarafiyaBridge,
  zubayda: buildZubayda,
  suhrawardi: buildSuhrawardi,
  'bab-wastani': buildBabWastani,
  maruf: buildMaruf,
  wazir: buildWazir,
  asifiya: buildAsifiya,
  sarai: buildSarai,
  ahmadiya: buildAhmadiya,
  muradiya: buildMuradiya,
  azbak: buildAzbak,
  'armenian-church': buildArmenianChurch,
  'latin-church': buildLatinChurch,
  industries: buildIndustries,
  khilani: buildKhilani,
  firdos: buildFirdos,
  'ramadan-mosque': buildRamadanMosque,
  ishtar: buildIshtar,
  palestine: buildPalestine,
  'national-theatre': buildNationalTheatre,
  'khilani-mosque': buildKhilaniMosque,
  nawbakhti: buildNawbakhti,
  qadiriya: buildQadiriya,
  zahawi: buildZahawi,
  abboud: buildAbboud,
  'marjan-building': buildMarjanBuilding,
  'central-bank': buildCentralBank,
  station: buildStation,
  bunnieh: buildBunnieh,
  'iraq-museum': buildIraqMuseum,
  jars: buildJars,
  eagles: buildEagles,
  'zawraa-gate': buildZawraaGate,
}

/** One famous place, ready for the graphics card. */
export interface LandmarkMeshes {
  /** Where its corners are counted from, in world metres. */
  readonly x: number
  readonly y: number
  readonly main: MeshData
  /** See ModelParts: only one of these two is on screen. */
  readonly near: MeshData | null
  readonly far: MeshData | null
  /** Railings that you can look through. */
  readonly lattice: MeshData | null
  readonly signs: Float32Array<ArrayBuffer>
  readonly murals: readonly Mural[]
  /** Metres from its middle to the end of a bridge. 0 for all others. */
  readonly reach: number
  readonly footprints: Footprints
  readonly ride: RideData
}

/** Metres from a wall that the motorcycle asks about. */
const WALL_MARGIN = 1.2

/**
 * `fine` adds the detailed sculptures. Everything else is always there. Without `statues`, a place that needs them is
 * built without them, which is enough to know its walls.
 */
export function buildLandmark(
  site: LandmarkSite,
  fine: boolean,
  statues: Statues = {},
): LandmarkMeshes {
  const build = MODELS[site.id]
  if (!build) throw new Error(`There is no model for ${site.id}`)
  const [x, y] = [Math.round(site.x), Math.round(site.y)]
  const writer = (): MeshWriter => new MeshWriter(x, y)
  const parts = { main: writer(), near: writer(), far: writer(), lattice: writer() }
  const signs = new BoxWriter(x, y)
  const floors: number[] = []
  const murals: Mural[] = []
  const solids = build(site, { ...parts, signs, floors, murals, fine, statues })
  const finish = (mesh: MeshWriter): MeshData | null => (mesh.empty ? null : mesh.finish())
  return {
    ...{ x, y, main: parts.main.finish(), near: finish(parts.near), far: finish(parts.far) },
    lattice: finish(parts.lattice),
    signs: signs.finish(),
    murals,
    reach: reachOf(site),
    footprints: footprintsOf(solids.map(({ ring, top }) => ({ outline: ring, height: top }))),
    ride: {
      walls: buildGrid(solids.flatMap(wallsAround), WALL_STRIDE, () => WALL_MARGIN),
      roads: buildGrid(floors, ROAD_STRIDE, (item) => (floors[item + 6] ?? 0) + 1),
    },
  }
}

const wallsAround = ({ ring, foot, top }: Solid): number[] =>
  Array.from({ length: ring.length / 2 }, (_, i) => i * 2).flatMap((i) => [
    ...[at(ring, i), at(ring, i + 1), at(ring, i + 2), at(ring, i + 3)],
    ...[foot, top, foot, top],
  ])

export const buffersOfLandmark = (landmark: LandmarkMeshes): ArrayBuffer[] => [
  ...[landmark.main, landmark.near, landmark.far, landmark.lattice].flatMap(buffersOf),
  landmark.signs.buffer,
  ...[landmark.footprints.heights, landmark.footprints.starts, landmark.footprints.points].map(
    (list) => list.buffer,
  ),
  ...buffersOfGrid(landmark.ride.walls),
  ...buffersOfGrid(landmark.ride.roads),
]
