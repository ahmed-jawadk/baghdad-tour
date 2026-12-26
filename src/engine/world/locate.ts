import type { PlaceName } from '@/shared/tile.ts'
import type { Districts } from '@/shared/world.ts'
import { insideShape } from './geometry.ts'

export interface Location {
  /** The name people use for this area. */
  readonly area: PlaceName | null
  readonly municipality: PlaceName | null
}

export function locate(districts: Districts, x: number, y: number): Location {
  const hood = districts.neighbourhoods.find((n) => n.shapes.some((s) => insideShape(x, y, s)))
  const everyday = districts.areaNames.find((a) => Math.hypot(a.x - x, a.y - y) <= a.radius)
  return {
    area: everyday ?? hood ?? null,
    municipality: districts.municipalities.find((m) => m.id === hood?.municipality) ?? null,
  }
}
