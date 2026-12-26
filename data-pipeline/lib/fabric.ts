import { TILE_SIZE, type Building, type Coordinates } from '../../src/shared/tile.ts'
import { FABRIC_FULL, type Fabric } from '../../src/shared/world.ts'

const CELL = 16
/** We test 4 × 4 points in every square. */
const STEP = 4
const POINTS = (CELL / STEP) ** 2

/** Where a horizontal line at height y crosses the outline, from west to east. */
function crossings(rings: readonly Coordinates[], y: number): number[] {
  const found: number[] = []
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
      const [xi, yi, xj, yj] = [ring[i], ring[i + 1], ring[j], ring[j + 1]] as [
        number,
        number,
        number,
        number,
      ]
      if (yi > y !== yj > y) found.push(((xj - xi) * (y - yi)) / (yj - yi) + xi)
    }
  }
  return found.sort((a, b) => a - b)
}

/** Measures how much of every 16 m square is covered by buildings. The game shows this when you look from very high. */
export class FabricGrid {
  readonly layout: Fabric
  private readonly hits: Uint8Array

  constructor(tiles: readonly { tx: number; ty: number }[]) {
    const [txs, tys] = [tiles.map((t) => t.tx), tiles.map((t) => t.ty)]
    const west = Math.min(...txs) * TILE_SIZE
    const north = (Math.max(...tys) + 1) * TILE_SIZE
    this.layout = {
      cell: CELL,
      west,
      north,
      columns: ((Math.max(...txs) + 1) * TILE_SIZE - west) / CELL,
      rows: (north - Math.min(...tys) * TILE_SIZE) / CELL,
    }
    this.hits = new Uint8Array(this.layout.columns * this.layout.rows)
  }

  add({ rings }: Building): void {
    const { west, north, columns, rows } = this.layout
    const ys = (rings[0] ?? []).filter((_, i) => i % 2 === 1)
    const first = Math.ceil(Math.min(...ys) / STEP - 0.5)
    for (let row = first; (row + 0.5) * STEP < Math.max(...ys); row++) {
      const y = (row + 0.5) * STEP
      const cellRow = Math.floor((north - y) / CELL)
      if (cellRow < 0 || cellRow >= rows) continue
      const edges = crossings(rings, y)
      for (let i = 0; i + 1 < edges.length; i += 2) {
        const [from, to] = [edges[i] as number, edges[i + 1] as number]
        for (let c = Math.ceil(from / STEP - 0.5); (c + 0.5) * STEP < to; c++) {
          const cellColumn = Math.floor(((c + 0.5) * STEP - west) / CELL)
          if (cellColumn < 0 || cellColumn >= columns) continue
          const index = cellRow * columns + cellColumn
          this.hits[index] = Math.min(POINTS, (this.hits[index] ?? 0) + 1)
        }
      }
    }
  }

  /** Few different values, so the file packs well. */
  bytes(): Uint8Array {
    return this.hits.map((n) => Math.round((n / POINTS) * FABRIC_FULL))
  }
}
