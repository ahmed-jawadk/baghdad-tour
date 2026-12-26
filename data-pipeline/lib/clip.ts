import { TILE_SIZE, tileIndex, tileKey } from '../../src/shared/tile.ts'

export interface LinePiece {
  readonly points: number[]
  /** One height for every point, or null when the whole line lies on the ground. */
  readonly heights: number[] | null
}

/**
 * Cuts a line at every tile border.
 * Both sides get exactly the same border point, so roads join without a gap when the tiles are drawn next to each other.
 */
export function clipLineToTiles(
  points: readonly number[],
  heights: readonly number[] | null = null,
): Map<string, LinePiece[]> {
  const pieces = new Map<string, LinePiece[]>()
  const start = (): LinePiece => ({ points: [], heights: heights && [] })
  let current = start()
  let currentKey = ''

  const finish = (): void => {
    if (current.points.length >= 4)
      pieces.set(currentKey, [...(pieces.get(currentKey) ?? []), current])
    current = start()
  }
  for (let i = 0; i + 3 < points.length; i += 2) {
    const [ax, ay, bx, by] = points.slice(i, i + 4) as [number, number, number, number]
    const crossings = [0, 1]
    for (const [a, b] of [
      [ax, bx],
      [ay, by],
    ] as const) {
      const [low, high] = a < b ? [a, b] : [b, a]
      for (let line = tileIndex(low) + 1; line * TILE_SIZE < high; line++) {
        crossings.push((line * TILE_SIZE - a) / (b - a))
      }
    }
    crossings.sort((p, q) => p - q)
    for (let c = 0; c + 1 < crossings.length; c++) {
      const [t0, t1] = [crossings[c] as number, crossings[c + 1] as number]
      if (t1 - t0 < 1e-9) continue
      const add = (t: number): void => {
        if (t === 0) current.points.push(ax, ay)
        else if (t === 1) current.points.push(bx, by)
        else current.points.push(snap(ax + (bx - ax) * t), snap(ay + (by - ay) * t))
        const [from, to] = [heights?.[i / 2] ?? 0, heights?.[i / 2 + 1] ?? 0]
        current.heights?.push(from + (to - from) * t)
      }
      const middle = (t0 + t1) / 2
      const key = tileKey(tileIndex(ax + (bx - ax) * middle), tileIndex(ay + (by - ay) * middle))
      if (key !== currentKey) {
        finish()
        currentKey = key
      }
      if (current.points.length === 0) add(t0)
      add(t1)
    }
  }
  finish()
  return pieces
}

/** Removes the tiny rounding error next to a border, so the point lies exactly on it. */
function snap(value: number): number {
  const border = Math.round(value / TILE_SIZE) * TILE_SIZE
  return Math.abs(value - border) < 1e-6 ? border : value
}
