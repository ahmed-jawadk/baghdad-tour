import { LAYERS, RIVER } from '@/config/city.ts'
import { at, lengthAround, orient, turn, inset } from '@/shared/outline.ts'
import type { AreaPiece, Coordinates } from '@/shared/tile.ts'
import { MeshWriter, rgb, type Corner, type Detail, type MeshData } from './mesh-writer.ts'
import { triangulate } from './polygon.ts'

export interface WaterMeshes {
  readonly surface: MeshData
  readonly banks: MeshData
  /** Invisible lids that open the ground above the water. */
  readonly openings: MeshData
}

/** Dry earth and stone at the top, wet and green at the water. */
const BANK_TOP = rgb('#a4957a')
const BANK_FOOT = rgb('#5d5a41')
const UP: Corner = [0, 0, 1]
const NOTHING: Detail = [0, 0, 0, 0]
/** Metres that a bank continues under the water. */
const BELOW = 0.6
/** A canal this wide or wider is as deep as the river. */
const FULL_DEPTH_WIDTH = 60
const SHALLOW = -1.6

function addFlat(mesh: MeshWriter, rings: readonly Coordinates[], up: number): void {
  const { points, index } = triangulate(rings)
  const corners: number[] = []
  for (let i = 0; i < points.length; i += 2)
    corners.push(
      mesh.corner([points[i] ?? 0, points[i + 1] ?? 0, up], UP, BANK_FOOT, 'plain', NOTHING),
    )
  for (let i = 0; i < index.length; i += 3)
    mesh.triangle(
      corners[index[i] as number] as number,
      corners[index[i + 1] as number] as number,
      corners[index[i + 2] as number] as number,
    )
}

/** The Tigris and the canals: a real opening in the ground with banks and water below street level. */
export function buildWater(areas: readonly AreaPiece[]): WaterMeshes {
  const surface = new MeshWriter(0, 0)
  const banks = new MeshWriter(0, 0)
  const openings = new MeshWriter(0, 0)
  for (const { rings: raw } of areas.filter((a) => a.kind === 'water')) {
    const rings = orient(raw)
    const outline = rings[0]
    if (!outline) continue
    const width = turn(outline) / rings.reduce((sum, ring) => sum + lengthAround(ring), 0)
    const depth = SHALLOW + (RIVER.level - SHALLOW) * Math.min(1, width / FULL_DEPTH_WIDTH)
    const slope = Math.min(RIVER.bank, width * RIVER.narrow)
    addFlat(surface, rings, depth)
    addFlat(openings, rings, LAYERS.opening)
    for (const ring of rings) addBank(banks, ring, slope, depth - BELOW)
  }
  return { surface: surface.finish(), banks: banks.finish(), openings: openings.finish() }
}

function addBank(mesh: MeshWriter, ring: Coordinates, slope: number, foot: number): void {
  const inner = inset(ring, slope)
  const steepness = Math.hypot(slope, foot)
  for (let i = 0; i < ring.length; i += 2) {
    const [ax, ay, bx, by] = [at(ring, i), at(ring, i + 1), at(ring, i + 2), at(ring, i + 3)]
    const length = Math.hypot(bx - ax, by - ay)
    if (length < 0.05) continue
    const normal: Corner = [
      (((ay - by) / length) * -foot) / steepness,
      (((bx - ax) / length) * -foot) / steepness,
      slope / steepness,
    ]
    const corners = [
      mesh.corner([ax, ay, 0.05], normal, BANK_TOP, 'dirt', NOTHING),
      mesh.corner([bx, by, 0.05], normal, BANK_TOP, 'dirt', NOTHING),
      mesh.corner([at(inner, i + 2), at(inner, i + 3), foot], normal, BANK_FOOT, 'dirt', NOTHING),
      mesh.corner([at(inner, i), at(inner, i + 1), foot], normal, BANK_FOOT, 'dirt', NOTHING),
    ] as const
    mesh.triangle(corners[0], corners[1], corners[2])
    mesh.triangle(corners[0], corners[2], corners[3])
  }
}
