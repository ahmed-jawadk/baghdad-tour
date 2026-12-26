import { DataTexture, NearestFilter, RedFormat, UnsignedByteType } from 'three/webgpu'
import { ivec2, textureLoad } from 'three/tsl'
import type { Node } from 'three/webgpu'
import { TILE_SIZE } from '@/shared/tile.ts'
import type { TileRun } from '@/shared/world.ts'
import type { Vec2 } from './parts.ts'

/**
 * A tiny picture with one pixel for every tile: is its detailed version on screen?
 * The far city looks into it and hides exactly those buildings, so nothing is drawn twice and there is never a gap.
 */
export class TileMask {
  private readonly picture: DataTexture
  private readonly pixels: Uint8Array
  private readonly west: number
  private readonly south: number
  private readonly columns: number

  constructor(runs: readonly TileRun[]) {
    this.west = Math.min(...runs.map((r) => r.tx)) - 1
    this.south = Math.min(...runs.map((r) => r.ty)) - 1
    // Rows are padded to a multiple of four bytes, which WebGL expects.
    this.columns = Math.ceil((Math.max(...runs.map((r) => r.tx + r.count)) + 1 - this.west) / 4) * 4
    const rows = Math.max(...runs.map((r) => r.ty)) + 2 - this.south
    this.pixels = new Uint8Array(this.columns * rows)
    this.picture = new DataTexture(this.pixels, this.columns, rows, RedFormat, UnsignedByteType)
    this.picture.minFilter = NearestFilter
    this.picture.magFilter = NearestFilter
    this.picture.needsUpdate = true
  }

  set(tx: number, ty: number, detailed: boolean): void {
    this.pixels[(ty - this.south) * this.columns + tx - this.west] = detailed ? 255 : 0
    this.picture.needsUpdate = true
  }

  /** `place` is x and z in the 3D world, where z grows to the south. */
  isDetailed(place: Vec2): Node<'bool'> {
    const column = place.x.div(TILE_SIZE).floor().sub(this.west)
    const row = place.y.negate().div(TILE_SIZE).floor().sub(this.south)
    const [columns, rows] = [this.columns, this.pixels.length / this.columns]
    const inside = column
      .greaterThanEqual(0)
      .and(column.lessThan(columns))
      .and(row.greaterThanEqual(0))
      .and(row.lessThan(rows))
    const pixel = ivec2(column.clamp(0, columns - 1).toInt(), row.clamp(0, rows - 1).toInt())
    return inside.and(textureLoad(this.picture, pixel).r.greaterThan(0.5))
  }

  dispose(): void {
    this.picture.dispose()
  }
}
