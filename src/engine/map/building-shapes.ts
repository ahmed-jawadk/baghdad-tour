import { COLOURS, LIGHT, ROOF_BY_KIND, ROOF_COLOURS, WALL_COLOURS } from '@/config/map.ts'
import { insideShape } from '@/engine/world/geometry.ts'
import { seededRandom, seedFromPosition } from '@/shared/random.ts'
import type { Building, BuildingKind, Coordinates } from '@/shared/tile.ts'
import { mixHex, PathsByColour, trace, type ColouredPath } from './paths.ts'

/** Buildings that can be painted together, from the ground up. */
export interface BuildingGroup {
  readonly shadows: Path2D
  readonly walls: readonly ColouredPath[]
  readonly windows: Path2D
  readonly roofs: readonly ColouredPath[]
  /** Stair rooms, water tanks and air conditioners. */
  readonly roofItems: {
    readonly walls: readonly ColouredPath[]
    readonly tops: readonly ColouredPath[]
  }
}

const FLOOR = 3.2
const WINDOW = { width: 1.3, gap: 1.9, from: 1.1, to: 2.4 } as const
/** Simple shapes only, out of respect: no rooftop items or windows. */
const PLAIN: readonly BuildingKind[] = ['worship', 'restricted']

/** Thinner than this is a wall or a monument, such as the Freedom Monument, and not a building with rooms. */
const THINNEST_ROOM = 5

const at = (points: Coordinates, i: number): number => points[i % points.length] ?? 0

/** Twice the area; positive when the ring runs anticlockwise. */
function turn(ring: Coordinates): number {
  let sum = 0
  for (let i = 0; i < ring.length; i += 2)
    sum += at(ring, i) * at(ring, i + 3) - at(ring, i + 2) * at(ring, i + 1)
  return sum
}

function reversed(ring: Coordinates): number[] {
  const out: number[] = []
  for (let i = ring.length - 2; i >= 0; i -= 2) out.push(at(ring, i), at(ring, i + 1))
  return out
}

function isThin(outline: Coordinates): boolean {
  let around = 0
  for (let i = 0; i < outline.length; i += 2)
    around += Math.hypot(
      at(outline, i + 2) - at(outline, i),
      at(outline, i + 3) - at(outline, i + 1),
    )
  // A long shape has an area of about half its outline times its thickness.
  return turn(outline) / around < THINNEST_ROOM
}

/** With the outside anticlockwise and the holes clockwise, the building is always on the left of its edges. */
const orient = (rings: readonly Coordinates[]): Coordinates[] =>
  rings.map((ring, i) => (turn(ring) > 0 === (i === 0) ? ring : reversed(ring)))

class GroupBuilder {
  private readonly shadows = new Path2D()
  private readonly walls = new PathsByColour()
  private readonly windows = new Path2D()
  private readonly roofs = new PathsByColour()
  private readonly itemWalls = new PathsByColour()
  private readonly itemTops = new PathsByColour()
  private readonly fine: boolean

  constructor(fine: boolean) {
    this.fine = fine
  }

  add(building: Building, plain: boolean): void {
    const rings = orient(building.rings)
    const outline = rings[0]
    if (!outline || outline.length < 6) return
    const random = seededRandom(seedFromPosition(at(outline, 0), at(outline, 1)))
    const pick = (list: readonly string[]): string =>
      list[Math.floor(random() * list.length)] ?? '#d8c7b5'
    const roof = pick(ROOF_BY_KIND[building.kind] ?? ROOF_COLOURS)
    const wall = pick(WALL_COLOURS)
    const { height, kind } = building
    const fine = this.fine && !plain && !isThin(outline)
    this.shadow(outline, height)
    for (const ring of rings) {
      this.wall(this.walls, ring, 0, height, wall)
      if (fine && kind !== 'industrial') this.addWindows(ring, height)
      trace(this.roofs.get(roof), ring, { dy: height * LIGHT.lean })
    }
    if (fine) this.addRoofItems(rings, height, random)
  }

  finish(): BuildingGroup {
    return {
      shadows: this.shadows,
      walls: this.walls.list(),
      windows: this.windows,
      roofs: this.roofs.list(),
      roofItems: { walls: this.itemWalls.list(), tops: this.itemTops.list() },
    }
  }

  /** The area the outline sweeps over when it slides along the sunlight. All parts turn the same way, so they merge. */
  private shadow(outline: Coordinates, height: number): void {
    const dx = height * LIGHT.shadowEast
    const dy = height * LIGHT.shadowNorth
    trace(this.shadows, outline)
    trace(this.shadows, outline, { dx, dy })
    for (let i = 0; i < outline.length; i += 2) {
      const [ax, ay, bx, by] = [
        at(outline, i),
        at(outline, i + 1),
        at(outline, i + 2),
        at(outline, i + 3),
      ]
      const side = [ax, ay, bx, by, bx + dx, by + dy, ax + dx, ay + dy]
      trace(this.shadows, turn(side) > 0 ? side : reversed(side))
    }
  }

  /** Only walls that face south can be seen. The more they face the sun, the brighter they are. */
  private wall(
    target: PathsByColour,
    ring: Coordinates,
    base: number,
    height: number,
    colour: string,
  ): void {
    const low = base * LIGHT.lean
    const high = (base + height) * LIGHT.lean
    for (let i = 0; i < ring.length; i += 2) {
      const [ax, ay, bx, by] = [at(ring, i), at(ring, i + 1), at(ring, i + 2), at(ring, i + 3)]
      if (bx <= ax) continue
      const sun =
        ((by - ay) * LIGHT.sunEast - (bx - ax) * LIGHT.sunNorth) / Math.hypot(bx - ax, by - ay)
      const shade = sun > 0.75 ? 0.95 : sun > 0.35 ? 0.78 : 0.58
      trace(target.get(mixHex(colour, shade)), [
        ...[ax, ay + low, bx, by + low],
        ...[bx, by + high, ax, ay + high],
      ])
    }
  }

  private addWindows(ring: Coordinates, height: number): void {
    const floors = Math.floor(height / FLOOR)
    for (let i = 0; i < ring.length; i += 2) {
      const [ax, ay, bx, by] = [at(ring, i), at(ring, i + 1), at(ring, i + 2), at(ring, i + 3)]
      const length = Math.hypot(bx - ax, by - ay)
      const count = Math.floor((length - WINDOW.gap) / (WINDOW.width + WINDOW.gap))
      if (bx <= ax || count < 1) continue
      const step = length / count
      for (let n = 0; n < count; n++) {
        const from = ((n + 0.5) * step - WINDOW.width / 2) / length
        const to = from + WINDOW.width / length
        const [x0, y0] = [ax + (bx - ax) * from, ay + (by - ay) * from]
        const [x1, y1] = [ax + (bx - ax) * to, ay + (by - ay) * to]
        for (let floor = 0; floor < floors; floor++) {
          const low = (floor * FLOOR + WINDOW.from) * LIGHT.lean
          const high = (floor * FLOOR + WINDOW.to) * LIGHT.lean
          trace(this.windows, [x0, y0 + low, x1, y1 + low, x1, y1 + high, x0, y0 + high])
        }
      }
    }
  }

  private addRoofItems(rings: readonly Coordinates[], height: number, random: () => number): void {
    const outline = rings[0] ?? []
    const area = turn(outline) / 2
    if (area < 45) return
    // Items stand in line with the longest wall.
    let [longest, east, north] = [0, 1, 0]
    for (let i = 0; i < outline.length; i += 2) {
      const [dx, dy] = [
        at(outline, i + 2) - at(outline, i),
        at(outline, i + 3) - at(outline, i + 1),
      ]
      const length = Math.hypot(dx, dy)
      if (length > longest) [longest, east, north] = [length, dx / length, dy / length]
    }
    const xs = outline.filter((_, i) => i % 2 === 0)
    const ys = outline.filter((_, i) => i % 2 === 1)
    const [x0, y0] = [Math.min(...xs), Math.min(...ys)]
    const [spanX, spanY] = [Math.max(...xs) - x0, Math.max(...ys) - y0]

    const place = (width: number, depth: number, tall: number, colour: string): void => {
      for (let attempt = 0; attempt < 5; attempt++) {
        const [x, y] = [x0 + random() * spanX, y0 + random() * spanY]
        const corner = (a: number, b: number): [number, number] => [
          x + (east * width * a - north * depth * b) / 2,
          y + (north * width * a + east * depth * b) / 2,
        ]
        const box = [...corner(-1, -1), ...corner(1, -1), ...corner(1, 1), ...corner(-1, 1)]
        const fits = [0, 2, 4, 6].every((i) => insideShape(at(box, i), at(box, i + 1), rings))
        if (!fits) continue
        this.wall(this.itemWalls, box, height, tall, colour)
        trace(this.itemTops.get(colour), box, { dy: (height + tall) * LIGHT.lean })
        return
      }
    }
    if (area < 900 && random() < 0.8) place(3, 3.8, 2.4, COLOURS.roofRoom)
    const tanks = 1 + Math.floor(Math.min(12, area / 160) * (0.5 + random()))
    for (let i = 0; i < tanks; i++) {
      const colour = COLOURS.waterTanks[Math.floor(random() * COLOURS.waterTanks.length)]
      place(1 + random() * 0.8, 1 + random() * 0.4, 1.1, colour ?? COLOURS.waterTanks[0])
    }
  }
}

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

/** `fine` adds windows and rooftop items. Low buildings are one group, then every tall building alone, from north to south, so front ones cover back ones. */
export function buildBuildings(
  buildings: readonly Building[],
  fine: boolean,
): {
  readonly low: BuildingGroup
  readonly tall: readonly BuildingGroup[]
} {
  const plain = findPlain(buildings)
  const build = (list: readonly Building[]): BuildingGroup => {
    const group = new GroupBuilder(fine)
    list.forEach((building) => group.add(building, plain.has(building)))
    return group.finish()
  }
  const south = (b: Building): number =>
    Math.min(...(b.rings[0] ?? []).filter((_, i) => i % 2 === 1))
  return {
    low: build(buildings.filter((b) => b.height < LIGHT.tall)),
    tall: buildings
      .filter((b) => b.height >= LIGHT.tall)
      .sort((a, b) => south(b) - south(a))
      .map((b) => build([b])),
  }
}
