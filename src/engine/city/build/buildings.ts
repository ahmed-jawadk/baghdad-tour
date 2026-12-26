import { ARCADE, FACADE, PARAPET, SHANASHEEL, TANK_COLOURS, UNIT_COLOUR } from '@/config/facade.ts'
import { insideShape } from '@/engine/world/geometry.ts'
import { findPlain } from '@/engine/world/plain-buildings.ts'
import { buildingLook, ROOF_COLOURS, WALL_COLOURS } from '@/shared/building-look.ts'
import { at, inset, isThin, lengthAround, longestWall, orient, turn } from '@/shared/outline.ts'
import type { Building, Coordinates, ShopStreet, Tile } from '@/shared/tile.ts'
import { addArcade, addBeam } from './kit/arcade.ts'
import { addConcreteBalcony, addIronBalcony } from './kit/balcony.ts'
import { addShanasheel } from './kit/shanasheel.ts'
import { addShopfronts } from './kit/shopfront.ts'
import { pickFrom, shade, WallFrame, type KitBoxes } from './kit/wall-frame.ts'
import { addPorch, addYard } from './kit/yard.ts'
import { shopStreets, type Arcade, type Lot } from './lots.ts'
import { rgb, type Corner, type MeshWriter, type Rgb, type Surface } from './mesh-writer.ts'
import { addFreedomMonument, isFreedomMonument } from './monuments.ts'
import { Neighbours, Streets, wallsOf, type Wall } from './neighbours.ts'
import { triangulate } from './polygon.ts'

/** Walls start a little below the ground, so there is never a gap. */
const FOOT = -0.4
/** Lower than this is a plinth or a kerb, and has no low wall around its roof. */
const LOWEST_ROOF = 2.6
/** Metres between a shop window and the edge of its street. */
const SHOP_REACH = 14
const UP: Corner = [0, 0, 1]
const PUBLIC = ['school', 'health', 'hotel', 'civic']

/** What a wall shows at street level and above it. */
interface Dress {
  readonly ground: Surface
  readonly upper: Surface
  readonly shops: ShopStreet
}
const BLANK: Dress = { ground: 'plain', upper: 'plain', shops: 'none' }

/** Everything about one building that its parts need to know. */
interface Job {
  readonly building: Building
  readonly colour: Rgb
  /** Material of the wall as a whole number, plus a number below 1 that makes this building different. */
  readonly look: number
  readonly random: () => number
}

/** Turns the buildings of one tile into walls, roofs and all parts of the facade kit. */
export class BuildingBuilder {
  private readonly lots: readonly Lot[]
  private readonly neighbours: Neighbours
  private readonly plain: ReadonlySet<Building>
  private readonly shopping: Streets
  private readonly mesh: MeshWriter
  private readonly kit: KitBoxes

  constructor(tile: Tile, lots: readonly Lot[], mesh: MeshWriter, kit: KitBoxes) {
    const buildings = lots.map((lot) => lot.building)
    this.lots = lots
    this.mesh = mesh
    this.kit = kit
    this.neighbours = new Neighbours(buildings)
    this.plain = findPlain(buildings)
    this.shopping = new Streets(shopStreets([...tile.roads, ...tile.beyond]))
  }

  buildAll(): void {
    this.lots.forEach((lot) => this.build(lot))
  }

  private build({ building, arcade, yard }: Lot): void {
    const rings = orient(building.rings)
    const outline = rings[0]
    if (!outline || outline.length < 6) return
    if (isFreedomMonument(building)) {
      addFreedomMonument(this.mesh, building)
      return
    }
    const { height, kind, style } = building
    const { roof, wall, random } = buildingLook(kind, style, outline)
    const seed = Math.min(0.999, random())
    const colour = rgb(WALL_COLOURS[wall] ?? '#d6bd94')
    const roofColour = rgb(ROOF_COLOURS[roof] ?? '#d8c7b5')
    const simple = this.plain.has(building) || isThin(outline) || height < LOWEST_ROOF
    const area = turn(outline) / 2
    const job: Job = { building, colour, look: wall + seed, random }

    if (arcade && !simple) this.addArcadeHouse(job, arcade, outline)
    else
      for (const ring of rings)
        for (const piece of wallsOf(ring)) {
          const dress = simple ? BLANK : this.dressOf(building, area, piece)
          this.addWalls(job, piece, dress)
          if (dress !== BLANK) this.addWallItems(job, piece, dress)
        }
    if (yard) {
      addYard(yard, (line) => this.frame(line), colour, random)
      if (random() < 0.6) this.addPorchTo(job, yard.parts[0]?.line, outline)
    }
    const walled = !simple && area / lengthAround(outline) > 1.4
    this.addRoof(rings, height, roofColour, shade(colour, 1.06), walled, seed)
    if (!simple)
      this.addRoofItems(rings, area, height - (walled ? PARAPET.height : 0), colour, random)
  }

  private frame(wall: Wall): WallFrame {
    return new WallFrame(wall, this.kit)
  }

  /** Walls against a neighbour stay blank, as they are in Baghdad. Shops only open towards a street with shops. */
  private dressOf(building: Building, area: number, wall: Wall): Dress {
    if (wall.length < 2.2 || this.neighbours.touches(wall, building, 1.6)) return BLANK
    const { kind, height, style } = building
    const same = (surface: Surface): Dress => ({ ground: surface, upper: surface, shops: 'none' })
    if (kind === 'industrial') return same('industrial')
    const large = height > 16 || area > 1100
    const upper = style === 'old' ? 'old' : large || PUBLIC.includes(kind) ? 'office' : 'house'
    if (kind === 'school' || kind === 'health') return same(upper)
    const shops = this.shopping.facing(wall, SHOP_REACH)?.road.shops
    if (!shops) return same(upper)
    return { ground: 'shop', upper: upper === 'house' ? 'shop' : upper, shops }
  }

  private addWalls({ building, colour, look }: Job, wall: Wall, { ground, upper }: Dress): void {
    const { height } = building
    if (ground === upper || height < FACADE.floor + 1) {
      this.addWall(wall, FOOT, height, colour, ground, look)
      return
    }
    this.addWall(wall, FOOT, FACADE.floor, colour, ground, look, height)
    this.addWall(wall, FACADE.floor, height, colour, upper, look)
  }

  private addWall(
    { ax, ay, bx, by, length, out }: Wall,
    foot: number,
    top: number,
    colour: Rgb,
    surface: Surface,
    look: number,
    /** Height of the whole building, when this is only its lower part. */
    whole = top,
  ): void {
    this.mesh.quad(
      [
        [ax, ay, foot],
        [bx, by, foot],
        [bx, by, top],
        [ax, ay, top],
      ],
      out,
      colour,
      surface,
      [
        [0, length, whole, look],
        [length, length, whole, look],
        [length, length, whole, look],
        [0, length, whole, look],
      ],
    )
  }

  /** A house on columns: shops in the shade behind them, and iron balconies above. */
  private addArcadeHouse(job: Job, arcade: Arcade, outline: Coordinates): void {
    const { building, colour, look, random } = job
    const { height } = building
    addArcade(this.mesh, arcade)
    const key = ({ ax, ay }: Wall): string => `${ax.toFixed(2)} ${ay.toFixed(2)}`
    const inner = new Set(arcade.fronts.map((front) => key(front.inner)))
    const outer = new Set(arcade.fronts.map((front) => key(front.outer)))
    for (const wall of wallsOf(arcade.ground)) {
      const shop = inner.has(key(wall)) && wall.length > 2
      this.addWall(wall, FOOT, ARCADE.height, colour, shop ? 'shop' : 'plain', look)
      const shops = this.shopping.facing(wall, SHOP_REACH)?.road.shops ?? 'mixed'
      if (shop)
        addShopfronts(this.frame(wall), shops, { covered: true, height, balcony: null }, random)
    }
    const area = turn(outline) / 2
    const balconies = random() < 0.8
    for (const wall of wallsOf(outline)) {
      const front = outer.has(key(wall))
      const surface = front ? 'arcade' : this.dressOf(building, area, wall).upper
      this.addWall(wall, ARCADE.height, height, colour, surface, look)
      if (!front) continue
      const frame = this.frame(wall)
      addBeam(frame, colour)
      frame.add(wall.length / 2, 0.16, height - 0.32, [wall.length, 0.46, 0.2], shade(colour, 1.08))
      if (balconies) this.addIronBalconies(frame, job)
    }
  }

  private addIronBalconies(frame: WallFrame, { building, colour, random }: Job): void {
    const { length } = frame.wall
    const bays = Math.max(1, Math.floor(length / FACADE.bays.arcade))
    const width = length / bays
    const floors = Math.floor((building.height - 0.4 - ARCADE.height) / FACADE.floor)
    // Every second or third window has one, in the same place on every floor.
    const every = 2 + Math.floor(random() * 2)
    const first = Math.floor(random() * every)
    for (let bay = first; bay < bays; bay += every)
      for (let floor = 0; floor < floors; floor++)
        addIronBalcony(
          frame,
          {
            along: (bay + 0.5) * width,
            width: Math.min(2.5, width * 0.82),
            floor: ARCADE.height + floor * FACADE.floor + 0.24,
          },
          colour,
        )
  }

  /** What stands out from a wall, so that the sun gives it real shadows. */
  private addWallItems(job: Job, wall: Wall, { ground, upper, shops }: Dress): void {
    const { building, colour, random } = job
    const { height } = building
    const frame = this.frame(wall)
    const floors = Math.floor((height - 0.4) / FACADE.floor)
    const balcony =
      upper === 'old' && floors > 1 && random() < SHANASHEEL.share
        ? addShanasheel(this.mesh, frame, building, this.neighbours, ground === 'shop', random)
        : null
    if (ground === 'shop') addShopfronts(frame, shops, { covered: false, height, balcony }, random)
    if (upper === 'office') this.addSunBreakers(frame, job, ground === 'shop' ? 1 : 0)
    if (upper !== 'shop' && upper !== 'house' && upper !== 'old') return
    const bays = Math.max(1, Math.floor(wall.length / FACADE.bays[upper]))
    const width = wall.length / bays
    const balconies = upper === 'shop' ? random() < 0.55 : upper === 'house' && random() < 0.22
    for (let bay = 0; bay < bays; bay++) {
      const middle = (bay + 0.5) * width
      for (let floor = 1; floor < floors; floor++) {
        const base = floor * FACADE.floor
        if (balconies && random() < 0.62)
          addConcreteBalcony(frame, { along: middle, width: width * 0.86, floor: base }, colour)
        else if (random() < 0.2) {
          const along = middle + width * 0.36
          const hidden =
            floor === 1 && balcony && along > balcony[0] - 0.5 && along < balcony[1] + 0.5
          if (!hidden) frame.add(along, 0.2, base + 0.35, [0.85, 0.36, 0.58], rgb(UNIT_COLOUR))
        }
      }
    }
  }

  /** Upright concrete fins between the windows keep the sun out of an office. Many blocks from the 1960s have them. */
  private addSunBreakers(frame: WallFrame, { building, colour, random }: Job, from: number): void {
    const { length } = frame.wall
    if (random() > 0.45 || length < 6) return
    const bays = Math.max(1, Math.floor(length / FACADE.bays.office))
    const foot = Math.max(from, 1) * FACADE.floor
    const size = [0.14, 0.55, building.height - foot - PARAPET.height] as const
    if (size[2] < 2) return
    for (let bay = 0; bay <= bays; bay++) {
      const along = Math.max(0.1, Math.min(length - 0.1, (bay * length) / bays))
      frame.add(along, 0.27, foot, size, shade(colour, 1.06))
    }
  }

  /** The entrance of a modern house is on the side of its garden. */
  private addPorchTo(
    { colour, random }: Job,
    street: Wall | undefined,
    outline: Coordinates,
  ): void {
    if (!street) return
    const facing = [...wallsOf(outline)]
      .filter(({ out }) => out[0] * street.out[0] + out[1] * street.out[1] > 0.97)
      .sort((a, b) => b.length - a.length)[0]
    if (facing && facing.length > 5) addPorch(this.frame(facing), colour, random)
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
        this.kit.boxes.add({
          x,
          y,
          bottom: roof,
          length,
          depth,
          height,
          turn: angle,
          colour: paint,
        })
        return
      }
    }
    // The small room at the top of the stairs.
    if (area < 900 && random() < 0.85) place(3.2, 4, 2.5, shade(colour, 1.02))
    const tanks = 1 + Math.floor(Math.min(12, area / 150) * (0.5 + random()))
    for (let i = 0; i < tanks; i++) {
      const paint = rgb(pickFrom(TANK_COLOURS, random))
      place(1 + random() * 0.7, 1 + random() * 0.4, 1.1 + random() * 0.4, paint)
    }
    const units = Math.floor(Math.min(8, area / 220) * random())
    for (let i = 0; i < units; i++) place(1.1, 0.8, 0.8, rgb(UNIT_COLOUR))
  }
}
