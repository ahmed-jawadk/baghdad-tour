import { AWNING_COLOURS, FACADE, PARAPET, TANK_COLOURS, UNIT_COLOUR } from '@/config/city.ts'
import { distanceToLine, insideShape } from '@/engine/world/geometry.ts'
import { at, isThin, lengthAround, longestWall, orient, turn, inset } from '@/shared/outline.ts'
import { findPlain } from '@/engine/world/plain-buildings.ts'
import { buildingLook, ROOF_COLOURS, WALL_COLOURS } from '@/shared/building-look.ts'
import type { Building, Coordinates, RoadPiece, Tile } from '@/shared/tile.ts'
import type { BoxWriter } from './box-writer.ts'
import { rgb, type Corner, type MeshWriter, type Rgb, type Surface } from './mesh-writer.ts'
import { addFreedomMonument, isFreedomMonument } from './monuments.ts'
import { triangulate } from './polygon.ts'

/** Walls start a little below the ground, so there is never a gap. */
const FOOT = -0.4
/** Lower than this is a plinth or a kerb, and has no low wall around its roof. */
const LOWEST_ROOF = 2.6
const MAIN_STREETS = ['trunk', 'primary', 'secondary', 'tertiary']
const UP: Corner = [0, 0, 1]

interface Wall {
  readonly ax: number
  readonly ay: number
  readonly bx: number
  readonly by: number
  readonly length: number
  /** Direction away from the building. */
  readonly out: Corner
}

interface Bounds {
  readonly building: Building
  readonly x0: number
  readonly y0: number
  readonly x1: number
  readonly y1: number
}

const shade = ([r, g, b]: Rgb, by: number): Rgb => [
  Math.min(255, r * by),
  Math.min(255, g * by),
  Math.min(255, b * by),
]

function boundsOf(building: Building): Bounds {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity]
  const outline = building.rings[0] ?? []
  for (let i = 0; i < outline.length; i += 2) {
    x0 = Math.min(x0, at(outline, i))
    x1 = Math.max(x1, at(outline, i))
    y0 = Math.min(y0, at(outline, i + 1))
    y1 = Math.max(y1, at(outline, i + 1))
  }
  return { building, x0, y0, x1, y1 }
}

function* wallsOf(ring: Coordinates): Generator<Wall> {
  for (let i = 0; i < ring.length; i += 2) {
    const [ax, ay, bx, by] = [at(ring, i), at(ring, i + 1), at(ring, i + 2), at(ring, i + 3)]
    const length = Math.hypot(bx - ax, by - ay)
    if (length < 0.05) continue
    yield { ax, ay, bx, by, length, out: [(by - ay) / length, (ax - bx) / length, 0] }
  }
}

/** Turns the buildings of one tile into walls, roofs and small boxes. */
export class BuildingBuilder {
  private readonly bounds: readonly Bounds[]
  private readonly plain: ReadonlySet<Building>
  private readonly streets: readonly RoadPiece[]
  private readonly mainStreets: readonly RoadPiece[]
  private readonly mesh: MeshWriter
  private readonly boxes: BoxWriter

  constructor(tile: Tile, mesh: MeshWriter, boxes: BoxWriter) {
    this.mesh = mesh
    this.boxes = boxes
    this.bounds = tile.buildings.map(boundsOf)
    this.plain = findPlain(tile.buildings)
    this.streets = tile.roads.filter((r) => r.level === 0 && r.kind !== 'path')
    this.mainStreets = this.streets.filter((r) => MAIN_STREETS.includes(r.kind))
  }

  buildAll(): void {
    for (const { building } of this.bounds) this.build(building)
  }

  private build(building: Building): void {
    const rings = orient(building.rings)
    const outline = rings[0]
    if (!outline || outline.length < 6) return
    if (isFreedomMonument(building)) {
      addFreedomMonument(this.mesh, building)
      return
    }
    const { height, kind } = building
    const { roof, wall, random } = buildingLook(kind, outline)
    const seed = Math.min(0.999, random())
    const wallColour = rgb(WALL_COLOURS[wall] ?? '#d6bd94')
    const roofColour = rgb(ROOF_COLOURS[roof] ?? '#d8c7b5')
    const simple = this.plain.has(building) || isThin(outline) || height < LOWEST_ROOF
    const area = turn(outline) / 2

    for (const ring of rings) {
      for (const wallPiece of wallsOf(ring)) {
        const surface = simple ? 'plain' : this.surfaceOf(building, area, wallPiece)
        this.addWall(wallPiece, height, wallColour, surface, wall + seed)
        if (surface !== 'plain') this.addWallItems(wallPiece, height, surface, wallColour, random)
      }
    }
    const walled = !simple && area / lengthAround(outline) > 1.4
    this.addRoof(rings, height, roofColour, shade(wallColour, 1.06), walled, seed)
    if (!simple)
      this.addRoofItems(rings, area, height - (walled ? PARAPET.height : 0), wallColour, random)
  }

  /** Walls against a neighbour stay blank, as they are in Baghdad. Shops only open towards a main street. */
  private surfaceOf(building: Building, area: number, wall: Wall): Surface {
    const [mx, my] = [(wall.ax + wall.bx) / 2, (wall.ay + wall.by) / 2]
    const [x, y] = [mx + wall.out[0] * 1.6, my + wall.out[1] * 1.6]
    if (wall.length < 2.2 || this.occupied(x, y, building)) return 'plain'
    const { kind, height } = building
    if (kind === 'industrial') return 'industrial'
    const [fx, fy] = [mx + wall.out[0] * 9, my + wall.out[1] * 9]
    const facesMainStreet = this.mainStreets.some(
      (road) => distanceToLine(fx, fy, road.points) < road.width / 2 + 8,
    )
    if (facesMainStreet && kind !== 'school' && kind !== 'health') return 'shop'
    if (height > 16 || area > 1100 || ['school', 'health', 'hotel', 'civic'].includes(kind))
      return 'office'
    return 'house'
  }

  private occupied(x: number, y: number, self: Building): boolean {
    return this.bounds.some(
      ({ building, x0, y0, x1, y1 }) =>
        building !== self &&
        x > x0 &&
        x < x1 &&
        y > y0 &&
        y < y1 &&
        insideShape(x, y, building.rings),
    )
  }

  private addWall(wall: Wall, height: number, colour: Rgb, surface: Surface, look: number): void {
    const { ax, ay, bx, by, length, out } = wall
    this.mesh.quad(
      [
        [ax, ay, FOOT],
        [bx, by, FOOT],
        [bx, by, height],
        [ax, ay, height],
      ],
      out,
      colour,
      surface,
      [
        [0, length, height, look],
        [length, length, height, look],
        [length, length, height, look],
        [0, length, height, look],
      ],
    )
  }

  private addRoof(
    rings: readonly Coordinates[],
    height: number,
    colour: Rgb,
    edge: Rgb,
    walled: boolean,
    seed: number,
  ): void {
    const { east, north } = longestWall(rings[0] ?? [])
    const top = walled ? height - PARAPET.height : height
    const inner = walled ? rings.map((ring) => inset(ring, PARAPET.thickness)) : rings
    const { points, index } = triangulate(inner)
    const first: number[] = []
    for (let i = 0; i < points.length; i += 2) {
      const [x, y] = [points[i] ?? 0, points[i + 1] ?? 0]
      const detail = [x * east + y * north, y * east - x * north, height, seed] as const
      first.push(this.mesh.corner([x, y, top], UP, colour, 'roof', detail))
    }
    for (let i = 0; i < index.length; i += 3)
      this.mesh.triangle(
        first[index[i] as number] as number,
        first[index[i + 1] as number] as number,
        first[index[i + 2] as number] as number,
      )
    if (!walled) return
    rings.forEach((ring, r) => {
      const inside = inner[r] ?? []
      for (let i = 0; i < ring.length; i += 2) {
        const [ax, ay, bx, by] = [at(ring, i), at(ring, i + 1), at(ring, i + 2), at(ring, i + 3)]
        const [cx, cy, dx, dy] = [
          at(inside, i),
          at(inside, i + 1),
          at(inside, i + 2),
          at(inside, i + 3),
        ]
        const length = Math.hypot(bx - ax, by - ay)
        if (length < 0.05) continue
        const flat = [0, length, height, seed] as const
        const details = [flat, flat, flat, flat] as const
        this.mesh.quad(
          [
            [ax, ay, height],
            [bx, by, height],
            [dx, dy, height],
            [cx, cy, height],
          ],
          UP,
          edge,
          'concrete',
          details,
        )
        this.mesh.quad(
          [
            [dx, dy, top],
            [cx, cy, top],
            [cx, cy, height],
            [dx, dy, height],
          ],
          [(ay - by) / length, (bx - ax) / length, 0],
          edge,
          'concrete',
          details,
        )
      }
    })
  }

  /** Balconies, awnings and air conditioners. They stand out from the wall, so the sun gives them real shadows. */
  private addWallItems(
    { ax, ay, bx, by, length, out }: Wall,
    height: number,
    surface: Surface,
    colour: Rgb,
    random: () => number,
  ): void {
    if (surface !== 'shop' && surface !== 'house') return
    const bays = Math.max(1, Math.floor(length / FACADE.bays[surface]))
    const width = length / bays
    const floors = Math.floor((height - 0.4) / FACADE.floor)
    const angle = Math.atan2(by - ay, bx - ax)
    const item = (
      along: number,
      away: number,
      bottom: number,
      size: readonly [length: number, depth: number, height: number],
      paint: Rgb,
    ): void =>
      this.boxes.add({
        x: ax + ((bx - ax) * along) / length + out[0] * away,
        y: ay + ((by - ay) * along) / length + out[1] * away,
        bottom,
        length: size[0],
        depth: size[1],
        height: size[2],
        turn: angle,
        colour: paint,
      })
    const balconies = surface === 'shop' ? random() < 0.55 : random() < 0.22
    const light = shade(colour, 1.08)
    for (let bay = 0; bay < bays; bay++) {
      const middle = (bay + 0.5) * width
      if (surface === 'shop' && random() < 0.5) {
        const paint = rgb(AWNING_COLOURS[Math.floor(random() * AWNING_COLOURS.length)] ?? '#8c3b2e')
        item(middle, 0.75, 2.95, [width * 0.94, 1.5, 0.1], paint)
      }
      for (let floor = 1; floor < floors; floor++) {
        const base = floor * FACADE.floor
        if (balconies && random() < 0.62) {
          item(middle, 0.5, base - 0.05, [width * 0.86, 1, 0.14], light)
          item(middle, 0.97, base + 0.09, [width * 0.86, 0.07, 0.82], shade(colour, 0.92))
        } else if (random() < 0.2) {
          item(middle + width * 0.32, 0.2, base + 0.35, [0.85, 0.36, 0.58], rgb(UNIT_COLOUR))
        }
      }
    }
  }

  private addRoofItems(
    rings: readonly Coordinates[],
    area: number,
    roof: number,
    colour: Rgb,
    random: () => number,
  ): void {
    if (area < 45) return
    const outline = rings[0] ?? []
    const { east, north } = longestWall(outline)
    const angle = Math.atan2(north, east)
    const xs = outline.filter((_, i) => i % 2 === 0)
    const ys = outline.filter((_, i) => i % 2 === 1)
    const [x0, y0] = [Math.min(...xs), Math.min(...ys)]
    const [spanX, spanY] = [Math.max(...xs) - x0, Math.max(...ys) - y0]
    const place = (length: number, depth: number, height: number, paint: Rgb): void => {
      for (let attempt = 0; attempt < 5; attempt++) {
        const [x, y] = [x0 + random() * spanX, y0 + random() * spanY]
        const fits = [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].every(([a = 0, b = 0]) => {
          const [u, v] = [(length / 2 + 0.3) * a, (depth / 2 + 0.3) * b]
          return insideShape(x + u * east - v * north, y + u * north + v * east, rings)
        })
        if (!fits) continue
        this.boxes.add({ x, y, bottom: roof, length, depth, height, turn: angle, colour: paint })
        return
      }
    }
    // The small room at the top of the stairs.
    if (area < 900 && random() < 0.85) place(3.2, 4, 2.5, shade(colour, 1.02))
    const tanks = 1 + Math.floor(Math.min(12, area / 150) * (0.5 + random()))
    for (let i = 0; i < tanks; i++) {
      const paint = rgb(TANK_COLOURS[Math.floor(random() * TANK_COLOURS.length)] ?? '#ddd8cc')
      place(1 + random() * 0.7, 1 + random() * 0.4, 1.1 + random() * 0.4, paint)
    }
    const units = Math.floor(Math.min(8, area / 220) * random())
    for (let i = 0; i < units; i++) place(1.1, 0.8, 0.8, rgb(UNIT_COLOUR))
  }
}
