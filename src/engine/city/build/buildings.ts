import {
  ARCADE,
  FACADE,
  PARAPET,
  RASHID,
  SHANASHEEL,
  TANK_COLOURS,
  UNIT_COLOUR,
} from '@/config/facade.ts'
import { distanceToLine, insideShape } from '@/engine/world/geometry.ts'
import { isStepped } from '@/shared/blocks.ts'
import { buildingLook, ROOF_COLOURS, WALL_COLOURS } from '@/shared/building-look.ts'
import { at, inset, lengthAround, longestWall, orient, turn } from '@/shared/outline.ts'
import type { Building, BuildingPart, Coordinates } from '@/shared/tile.ts'
import { BLANK, type Dress, type Dresser } from './dress.ts'
import { addArcade, addBeam, addDownpipe, addLantern } from './kit/arcade.ts'
import { addConcreteBalcony, addIronBalcony, addLongBalcony } from './kit/balcony.ts'
import { addShanasheel } from './kit/shanasheel.ts'
import { addShopfronts } from './kit/shopfront.ts'
import { pickFrom, shade, WallFrame, type KitBoxes } from './kit/wall-frame.ts'
import { addPorch, addYard } from './kit/yard.ts'
import { frontAbove, wallsBehindColumns, type Arcade, type Lot } from './lots.ts'
import { rgb, type Corner, type MeshWriter, type Rgb, type Surface } from './mesh-writer.ts'
import { wallsOf, type Wall } from './neighbours.ts'
import { triangulate } from './polygon.ts'
import { packShop, shopsAlong, type Shop } from './shops.ts'

/** Walls start a little below the ground, so there is never a gap. */
const FOOT = -0.4
const UP: Corner = [0, 0, 1]
const DOWN: Corner = [0, 0, -1]

/** Everything about one building that its parts need to know. */
interface Job {
  readonly building: Building
  readonly colour: Rgb
  /** Material of the wall as a whole number, plus a number below 1 that makes this building different. */
  readonly look: number
  readonly random: () => number
}

/** What all shops along one wall have in common. */
interface ShopWalls {
  /** Height of the wall with the shops, and of the whole building. */
  readonly top: number
  readonly height: number
  readonly colour: Rgb
  readonly look: number
  readonly covered: boolean
  readonly restored: boolean
}

/** Metres. A smaller part of a building is an edge, a column or a roof. */
const ROOMS = { height: 6, width: 4 } as const

/** Turns the buildings of one tile into walls, roofs and all parts of the facade kit. */
export class BuildingBuilder {
  private readonly lots: readonly Lot[]
  private readonly dresser: Dresser
  private readonly mesh: MeshWriter
  private readonly kit: KitBoxes

  constructor(lots: readonly Lot[], dresser: Dresser, mesh: MeshWriter, kit: KitBoxes) {
    this.lots = lots
    this.mesh = mesh
    this.kit = kit
    this.dresser = dresser
  }

  buildAll(): void {
    this.lots.forEach((lot) => this.build(lot))
  }

  private build({ building, arcade, yard }: Lot): void {
    const rings = orient(building.rings)
    const outline = rings[0]
    if (!outline || outline.length < 6) return
    const { height, kind, style } = building
    const { roof, wall, random } = buildingLook(kind, style, outline)
    const seed = Math.min(0.999, random())
    const colour = rgb(WALL_COLOURS[wall] ?? '#d6bd94')
    const roofColour = rgb(ROOF_COLOURS[roof] ?? '#d8c7b5')
    const simple = this.dresser.isSimple(building, outline)
    const area = turn(outline) / 2
    const job: Job = { building, colour, look: wall + seed, random }

    const dressOf = (wall: Wall): Dress =>
      simple ? BLANK : this.dresser.of(building, outline, wall)

    if (building.parts && isStepped(building)) {
      this.addStepped(job, building.parts, roofColour, seed, simple)
      return
    }
    if (building.parts) {
      const roofs = this.addParts(job, building.parts, rings, dressOf)
      if (roofs) {
        for (const part of roofs) this.addRoof(part, height, roofColour, colour, false, seed)
        return
      }
    } else if (arcade && !simple) this.addArcadeHouse(job, arcade, outline)
    else for (const ring of rings) this.addOutline(job, ring, dressOf)
    if (yard) {
      addYard(yard, (line) => this.frame(line), colour, random)
      if (random() < 0.6) this.addPorchTo(job, yard.parts[0]?.line, outline)
    }
    const walled = !simple && area / lengthAround(outline) > 1.4
    this.addRoof(rings, height, roofColour, shade(colour, 1.06), walled, seed)
    if (!simple)
      this.addRoofItems(rings, area, height - (walled ? PARAPET.height : 0), colour, random)
  }

  /** All walls around a building, or around a hole in it. */
  private addOutline(job: Job, ring: Coordinates, dressOf: (wall: Wall) => Dress): void {
    for (const piece of wallsOf(ring)) {
      const dress = dressOf(piece)
      const shops =
        dress.ground === 'shop'
          ? shopsAlong(piece, dress.shops, this.dresser.isRestored(piece))
          : []
      this.addWalls(job, piece, dress, shops)
      if (dress !== BLANK) this.addWallItems(job, piece, dress, shops)
    }
  }

  /**
   * An arch, a gate or a house above a street: its parts stand beside the road and span it.
   * Returns the outlines that need their own roof, or null when one roof covers all of them.
   */
  private addParts(
    job: Job,
    parts: readonly BuildingPart[],
    whole: readonly Coordinates[],
    dressOf: (wall: Wall) => Dress,
  ): Coordinates[][] | null {
    const { building, colour, look } = job
    const edges = whole.map((ring) => [...ring, ...ring.slice(0, 2)])
    /** False for the walls inside the passage, where a balcony or a shop would stand in the way. */
    const outside = ({ ax, ay, bx, by }: Wall): boolean =>
      edges.some((edge) => distanceToLine((ax + bx) / 2, (ay + by) / 2, edge) < 0.15)
    const oriented = parts.map(({ foot, rings }) => ({ foot, rings: orient(rings) }))
    for (const { foot, rings } of oriented) {
      if (foot === 0) {
        for (const ring of rings)
          this.addOutline(job, ring, (wall) => (outside(wall) ? dressOf(wall) : BLANK))
        continue
      }
      for (const ring of rings)
        for (const wall of wallsOf(ring))
          this.addWall(wall, foot, building.height, colour, 'plain', look)
      this.addCeiling(rings, foot, shade(colour, 0.92))
    }
    const areaOf = (rings: readonly Coordinates[]): number =>
      rings.reduce((sum, ring) => sum + turn(ring) / 2, 0)
    const covered = oriented.reduce((sum, { rings }) => sum + areaOf(rings), 0)
    return covered > areaOf(orient(whole)) * 0.98 ? null : oriented.map(({ rings }) => rings)
  }

  /**
   * A building that the map draws in detail: a wide base with a tower on it, or floors that step back. Every part has
   * its own walls and roof. Only walls that are large enough for rooms behind them get windows.
   */
  private addStepped(
    { colour, look }: Job,
    parts: readonly BuildingPart[],
    roofColour: Rgb,
    seed: number,
    simple: boolean,
  ): void {
    for (const part of parts) {
      const { foot, top } = part
      const rings = orient(part.rings)
      /** Another part stands right in front of the whole wall. */
      const isHidden = ({ ax, ay, bx, by, out }: Wall): boolean => {
        const [x, y] = [(ax + bx) / 2 + out[0] * 0.3, (ay + by) / 2 + out[1] * 0.3]
        return parts.some(
          (other) =>
            other !== part &&
            other.foot <= foot &&
            other.top >= top &&
            insideShape(x, y, other.rings),
        )
      }
      const rooms = !simple && top - foot > ROOMS.height
      for (const ring of rings)
        for (const wall of wallsOf(ring)) {
          if (isHidden(wall)) continue
          const surface = rooms && wall.length > ROOMS.width ? 'office' : 'plain'
          this.addWall(wall, foot || FOOT, top, colour, surface, look)
        }
      this.addRoof(rings, top, roofColour, colour, false, seed)
      if (foot > 0) this.addCeiling(rings, foot, shade(colour, 0.92))
    }
  }

  /** What you see above you while you ride through an arch. */
  private addCeiling(rings: readonly Coordinates[], up: number, colour: Rgb): void {
    const { points, index } = triangulate(rings)
    const first: number[] = []
    for (let i = 0; i < points.length; i += 2)
      first.push(
        this.mesh.corner(
          [points[i] ?? 0, points[i + 1] ?? 0, up],
          DOWN,
          colour,
          'concrete',
          [0, 0, 0, 0],
        ),
      )
    for (let i = 0; i < index.length; i += 3)
      this.mesh.triangle(
        first[index[i] as number] as number,
        first[index[i + 2] as number] as number,
        first[index[i + 1] as number] as number,
      )
  }

  private frame(wall: Wall): WallFrame {
    return new WallFrame(wall, this.kit)
  }

  private addWalls(
    { building, colour, look }: Job,
    wall: Wall,
    { ground, upper }: Dress,
    shops: readonly Shop[],
  ): void {
    const { height } = building
    if (shops.length > 0) {
      const top = height < FACADE.floor + 1 ? height : FACADE.floor
      const restored = this.dresser.isRestored(wall)
      this.addShopWalls(wall, shops, { top, height, colour, look, covered: false, restored })
      if (top < height) this.addWall(wall, top, height, colour, upper, look)
      return
    }
    if (ground === upper || height < FACADE.floor + 1) {
      this.addWall(wall, FOOT, height, colour, ground, look)
      return
    }
    this.addWall(wall, FOOT, FACADE.floor, colour, ground, look, height)
    this.addWall(wall, FACADE.floor, height, colour, upper, look)
  }

  /** One piece of wall for each shop, because every shop tells the shader what it sells. */
  private addShopWalls(
    { ax, ay, bx, by, length, out }: Wall,
    shops: readonly Shop[],
    of: ShopWalls,
  ): void {
    const at = (along: number, up: number): Corner => {
      // Exactly the corner of the house, otherwise light shines through a crack as thin as a hair.
      if (length - along < 0.001) return [bx, by, up]
      const share = along / length
      return [ax + (bx - ax) * share, ay + (by - ay) * share, up]
    }
    for (const shop of shops) {
      const { from, to } = shop
      const whole = packShop(shop, of.height, of)
      this.mesh.quad(
        [at(from, FOOT), at(to, FOOT), at(to, of.top), at(from, of.top)],
        out,
        of.colour,
        'shop',
        [
          [from, length, whole, of.look],
          [to, length, whole, of.look],
          [to, length, whole, of.look],
          [from, length, whole, of.look],
        ],
      )
    }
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
    addArcade(this.mesh, arcade, random() < RASHID.leafy)
    for (const { wall, shops: open } of wallsBehindColumns(arcade)) {
      if (!open) {
        this.addWall(wall, FOOT, ARCADE.height, colour, 'plain', look)
        continue
      }
      const street = this.dresser.shopStreet(wall)?.shops ?? 'mixed'
      const restored = this.dresser.isRestored(wall)
      const shops = shopsAlong(wall, street, restored)
      const frame = this.frame(wall)
      this.addShopWalls(wall, shops, {
        ...{ top: ARCADE.height, height, colour, look, covered: true, restored },
      })
      addShopfronts(
        frame,
        shops,
        street,
        { covered: true, restored, height, balcony: null },
        random,
      )
      for (const { to } of shops.slice(0, -1)) if (random() < 0.5) addLantern(frame, to, 2.35)
    }
    /** From nothing at all to one long balcony in front of the whole house. */
    const taste = random()
    const white = random() < RASHID.whiteIron
    for (const wall of wallsOf(outline)) {
      const front = frontAbove(arcade, wall)
      const surface = front ? 'arcade' : this.dresser.of(building, outline, wall).upper
      this.addWall(wall, ARCADE.height, height, colour, surface, look)
      if (!front) continue
      const frame = this.frame(wall)
      addBeam(frame, front.edge, colour)
      frame.add(wall.length / 2, 0.16, height - 0.32, [wall.length, 0.46, 0.2], shade(colour, 1.08))
      const light = shade(colour, 1.1)
      for (let floor = ARCADE.height + FACADE.floor; floor < height - 1.6; floor += FACADE.floor)
        frame.add(wall.length / 2, 0.06, floor - 0.05, [wall.length, 0.16, 0.16], light)
      if (wall.length > 5) addDownpipe(frame, 0.22, height)
      if (taste > 0.85 || wall.length < 3) continue
      if (taste < 0.36 && wall.length > 6) this.addLongBalconies(frame, job, white)
      else this.addIronBalconies(frame, job, white)
    }
  }

  private balconyFloors({ building }: Job): number[] {
    const count = Math.floor((building.height - 0.4 - ARCADE.height) / FACADE.floor)
    return Array.from({ length: Math.max(0, count) }, (_, i) => {
      return ARCADE.height + i * FACADE.floor + 0.24
    })
  }

  private addLongBalconies(frame: WallFrame, job: Job, white: boolean): void {
    const { length } = frame.wall
    // The lowest one is always there. Above it, some houses have a second one.
    const [first, ...others] = this.balconyFloors(job)
    const floors = job.random() < 0.4 ? [first, ...others] : [first]
    for (const floor of floors)
      if (floor !== undefined)
        addLongBalcony(
          this.mesh,
          frame,
          { along: length / 2, width: length - 0.7, floor },
          job.colour,
          white,
        )
    this.addWallLanterns(frame, job)
  }

  /** Lanterns between some windows of the first floor. */
  private addWallLanterns(frame: WallFrame, { random }: Job): void {
    const { length } = frame.wall
    const bays = Math.max(1, Math.floor(length / FACADE.bays.arcade))
    for (let bay = 1; bay < bays; bay += 2)
      if (random() < 0.6) addLantern(frame, (bay * length) / bays, ARCADE.height + 2.1)
  }

  private addIronBalconies(frame: WallFrame, job: Job, white: boolean): void {
    const { colour, random } = job
    const { length } = frame.wall
    const bays = Math.max(1, Math.floor(length / FACADE.bays.arcade))
    const width = length / bays
    // Every second or third window has one, in the same place on every floor.
    const every = 2 + Math.floor(random() * 2)
    const first = Math.floor(random() * every)
    for (let bay = first; bay < bays; bay += every)
      for (const floor of this.balconyFloors(job))
        addIronBalcony(
          frame,
          { along: (bay + 0.5) * width, width: Math.min(2.5, width * 0.82), floor },
          colour,
          white,
        )
    this.addWallLanterns(frame, job)
  }

  /** What stands out from a wall, so that the sun gives it real shadows. */
  private addWallItems(
    job: Job,
    wall: Wall,
    { ground, upper, shops: street }: Dress,
    shops: readonly Shop[],
  ): void {
    const { building, colour, random } = job
    const { height } = building
    const frame = this.frame(wall)
    const floors = Math.floor((height - 0.4) / FACADE.floor)
    const balcony =
      upper === 'old' && floors > 1 && random() < SHANASHEEL.share
        ? addShanasheel(
            this.mesh,
            frame,
            building,
            this.dresser.neighbours,
            ground === 'shop',
            random,
          )
        : null
    if (ground === 'shop')
      addShopfronts(
        frame,
        shops,
        street,
        { covered: false, restored: this.dresser.isRestored(wall), height, balcony },
        random,
      )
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
