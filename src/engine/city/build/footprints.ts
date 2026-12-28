import { insideRing } from '@/engine/world/geometry.ts'
import type { Coordinates } from '@/shared/tile.ts'

/** Outlines and heights of buildings, so the camera can stay out of them. */
export interface Footprints {
  readonly heights: Float32Array<ArrayBuffer>
  /** Where the outline of each building starts in `points`, plus one last entry for the end. */
  readonly starts: Uint32Array<ArrayBuffer>
  readonly points: Float32Array<ArrayBuffer>
}

export function footprintsOf(
  buildings: readonly { readonly outline: Coordinates; readonly height: number }[],
): Footprints {
  const starts = [0]
  const points: number[] = []
  for (const { outline } of buildings) {
    points.push(...outline)
    starts.push(points.length)
  }
  return {
    heights: new Float32Array(buildings.map((b) => b.height)),
    starts: new Uint32Array(starts),
    points: new Float32Array(points),
  }
}

/** The highest roof at a world position, or 0 where there is none. */
export function roofAt({ heights, starts, points }: Footprints, x: number, y: number): number {
  let highest = 0
  heights.forEach((height, i) => {
    if (height <= highest) return
    const outline = points.subarray(starts[i], starts[i + 1])
    if (insideRing(x, y, outline as unknown as readonly number[])) highest = height
  })
  return highest
}
