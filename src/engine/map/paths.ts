import type { Coordinates } from '@/shared/tile.ts'

export interface ColouredPath {
  readonly path: Path2D
  readonly colour: string
}

export function trace(
  path: Path2D,
  points: Coordinates,
  { close = true, dx = 0, dy = 0 } = {},
): void {
  for (let i = 0; i + 1 < points.length; i += 2) {
    const x = (points[i] ?? 0) + dx
    const y = (points[i + 1] ?? 0) + dy
    if (i === 0) path.moveTo(x, y)
    else path.lineTo(x, y)
  }
  if (close) path.closePath()
}

/** Collects shapes by colour. Drawing one big path is much faster than drawing many small ones. */
export class PathsByColour {
  private readonly paths = new Map<string, Path2D>()

  get(colour: string): Path2D {
    let path = this.paths.get(colour)
    if (!path) this.paths.set(colour, (path = new Path2D()))
    return path
  }

  list(): ColouredPath[] {
    return [...this.paths].map(([colour, path]) => ({ path, colour }))
  }
}

export const mixHex = (hex: string, factor: number): string =>
  `rgb(${[1, 3, 5].map((i) => Math.round(Math.min(255, parseInt(hex.slice(i, i + 2), 16) * factor))).join(', ')})`
