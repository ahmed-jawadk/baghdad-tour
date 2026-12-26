import { at } from '@/shared/outline.ts'
import type { Building, BuildingKind } from '@/shared/tile.ts'
import { insideShape } from './geometry.ts'

/** Simple shapes only, out of respect: no rooftop items or windows. */
const PLAIN: readonly BuildingKind[] = ['worship', 'restricted', 'monument']
/** Places of worship, and also the walls around a shrine and every building inside those walls. */
export function findPlain(buildings: readonly Building[]): ReadonlySet<Building> {
  const surrounds = (outer: Building, inner: Building): boolean =>
    outer !== inner &&
    insideShape(at(inner.rings[0] ?? [], 0), at(inner.rings[0] ?? [], 1), outer.rings.slice(0, 1))
  const worship = buildings.filter((b) => b.kind === 'worship')
  const walls = buildings.filter((b) => worship.some((inner) => surrounds(b, inner)))
  return new Set(
    buildings.filter(
      (b) => PLAIN.includes(b.kind) || walls.includes(b) || walls.some((w) => surrounds(w, b)),
    ),
  )
}
