import type { Building } from './tile.ts'

/** A part this much lower than its building, in metres, belongs to a building that the map draws in detail. */
const STEP = 0.05

/** True for a building whose parts have different heights, such as a tower on a wide base. */
export const isStepped = ({ parts, height }: Building): boolean =>
  parts?.some(({ top }) => top < height - STEP) ?? false

/**
 * The same building as simple blocks without parts, for everything that only needs an outline and a height: the far
 * city, the flat map and the camera. Otherwise a wide base would be as high as the tower on it.
 */
export function blocksOf(building: Building): readonly Building[] {
  if (!building.parts || !isStepped(building)) return [building]
  const { parts, ...whole } = building
  return parts.map(({ top, rings }) => ({ ...whole, height: top, rings }))
}
