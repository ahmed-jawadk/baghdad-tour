import { PICTURES } from '@/config/map.ts'
import type { Tile } from '@/shared/tile.ts'
import type { Bounds } from './camera.ts'
import { buildStanding, drawShade, drawStanding, type Standing } from './standing.ts'

/** The buildings and trees of one tile, painted once. */
export interface Picture {
  readonly bounds: Bounds
  readonly level: number
  readonly shade: ImageBitmap
  readonly standing: ImageBitmap
}

const pixelsOf = ({ shade, standing }: Picture): number =>
  shade.width * shade.height + standing.width * standing.height

/**
 * Keeps painted pictures of tiles. Painting thousands of buildings takes too long to repeat in every frame,
 * but placing a finished picture is almost free.
 */
export class PictureStore {
  private readonly shapes = new WeakMap<Tile, Standing>()
  private readonly pictures = new Map<Tile, Picture>()
  private pixels = 0

  static levelFor(scale: number): number {
    return PICTURES.levels.find((level) => level >= scale * 0.75) ?? 4
  }

  shapesOf(tile: Tile, fine: boolean): Standing {
    let shapes = this.shapes.get(tile)
    if (!shapes || (fine && !shapes.fine)) {
      shapes = buildStanding(tile, fine)
      this.shapes.set(tile, shapes)
    }
    return shapes
  }

  get(tile: Tile): Picture | undefined {
    return this.pictures.get(tile)
  }

  /** Paints missing pictures until the time for this frame is used up. Returns true when some are still missing. */
  prepare(tiles: readonly Tile[], scale: number): boolean {
    const level = PictureStore.levelFor(scale)
    const started = performance.now()
    let missing = false
    for (const tile of tiles) {
      const old = this.pictures.get(tile)
      if (old) {
        // Move to the end, so the pictures used longest ago stay at the front.
        this.pictures.delete(tile)
        this.pictures.set(tile, old)
      }
      if (old?.level === level || (tile.buildings.length === 0 && tile.areas.length === 0)) continue
      if (performance.now() - started > PICTURES.budgetMs) {
        missing = true
        continue
      }
      this.remove(tile)
      const picture = this.paint(tile, level)
      if (!picture) continue
      this.pictures.set(tile, picture)
      this.pixels += pixelsOf(picture)
    }
    const visible = new Set(tiles)
    for (const tile of this.pictures.keys()) {
      if (this.pixels <= PICTURES.maxPixels) break
      if (!visible.has(tile)) this.remove(tile)
    }
    return missing
  }

  dispose(): void {
    for (const tile of [...this.pictures.keys()]) this.remove(tile)
  }

  private remove(tile: Tile): void {
    const picture = this.pictures.get(tile)
    if (!picture) return
    this.pictures.delete(tile)
    this.pixels -= pixelsOf(picture)
    // Gives the graphics memory back right away instead of waiting for the browser.
    picture.shade.close()
    picture.standing.close()
  }

  private paint(tile: Tile, level: number): Picture | null {
    const shapes = this.shapesOf(tile, level >= PICTURES.fineFrom)
    const { bounds } = shapes
    if (bounds.x1 <= bounds.x0) return null
    const draw = (scale: number, paint: typeof drawShade): ImageBitmap => {
      const width = Math.ceil((bounds.x1 - bounds.x0) * scale)
      const height = Math.ceil((bounds.y1 - bounds.y0) * scale)
      const canvas = new OffscreenCanvas(width, height)
      const context = canvas.getContext('2d')
      if (!context) throw new Error('This browser cannot draw the map')
      context.setTransform(scale, 0, 0, -scale, -bounds.x0 * scale, bounds.y1 * scale)
      paint(context, shapes)
      return canvas.transferToImageBitmap()
    }
    // Half as sharp: cheaper, and it gives the shadows a soft edge.
    return {
      bounds,
      level,
      shade: draw(level / 2, drawShade),
      standing: draw(level, drawStanding),
    }
  }
}
