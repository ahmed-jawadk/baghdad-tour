/**
 * The tile format: one compact binary file per 256 × 256 m square of the city.
 * The data pipeline writes it and the game reads it, so both use this one file.
 *
 * Points are stored as whole steps of 5 cm, and each point as the difference from the previous one.
 * Small differences need only one or two bytes.
 */
export const TILE_SIZE = 256
export const UNITS_PER_METRE = 20
/** Heights need smaller steps of 5 mm. On a smooth ramp, 5 cm would be a bump. */
const HEIGHT_UNITS = 200
export const TILE_FORMAT_VERSION = 10

export const ROAD_KINDS = [
  'motorway',
  'trunk',
  'primary',
  'secondary',
  'tertiary',
  'street',
  'service',
  'track',
  'pedestrian',
  'path',
  /** Only for people, paved from house to house, with a tram in the middle. */
  'promenade',
] as const
export type RoadKind = (typeof ROAD_KINDS)[number]

export const AREA_KINDS = [
  'water',
  'park',
  'grove',
  'farmland',
  'plaza',
  'sport',
  /** Ground with graves on it. Only the cemeteries that the pipeline is told about. */
  'cemetery',
] as const
export type AreaKind = (typeof AREA_KINDS)[number]

export const BUILDING_KINDS = [
  'generic',
  'house',
  'shop',
  'worship',
  'school',
  'health',
  'civic',
  'industrial',
  'hotel',
  'restricted',
  /** Monuments, tombs, old gates and ruins. Always a plain shape until it has its own model. */
  'monument',
] as const
export type BuildingKind = (typeof BUILDING_KINDS)[number]

/** traced: drawn by a person in OSM. detected: found by a computer in satellite images. plot: made by our plot maker. */
export const BUILDING_SOURCES = ['traced', 'detected', 'plot'] as const
export type BuildingSource = (typeof BUILDING_SOURCES)[number]

/** How a building is dressed. old: brick and shanasheel. arcade: on columns above the pavement. villa: behind a garden wall. */
export const BUILDING_STYLES = ['modern', 'old', 'arcade', 'villa'] as const
export type BuildingStyle = (typeof BUILDING_STYLES)[number]

/** What the shops along a street sell. mixed is everything that a normal shopping street has. */
export const SHOP_STREETS = ['none', 'mixed', 'books', 'copper'] as const
export type ShopStreet = (typeof SHOP_STREETS)[number]

/**
 * The look of a flyover or an underpass. pale: new concrete, kerbs in black and yellow, piers like a Y. waves: the same,
 * with painted waves on the walls of an open ramp.
 */
export const ROAD_FINISHES = ['plain', 'pale', 'waves'] as const
export type RoadFinish = (typeof ROAD_FINISHES)[number]

export interface PlaceName {
  readonly ar: string
  /** Empty when no English name is known. We never invent one. */
  readonly en: string
}

/** Flat list of world coordinates in metres: x0, y0, x1, y1, … */
export type Coordinates = readonly number[]

export interface RoadPiece {
  readonly kind: RoadKind
  readonly oneway: boolean
  readonly bridge: boolean
  readonly tunnel: boolean
  readonly link: boolean
  /** Motor vehicles are not allowed. */
  readonly restricted: boolean
  readonly shops: ShopStreet
  /** Only where photos show something else than plain concrete. */
  readonly finish?: RoadFinish
  /** 0 is the ground, negative is below it and positive is above it. */
  readonly level: number
  readonly width: number
  readonly name: PlaceName | null
  readonly points: Coordinates
  /** Metres above the ground for every point, on bridges, in tunnels and on ramps. Null when the road is flat. */
  readonly heights: readonly number[] | null
}

export interface AreaPiece {
  readonly kind: AreaKind
  readonly name: PlaceName | null
  /** Outer ring first, then holes. Rings are not closed. */
  readonly rings: readonly Coordinates[]
}

/** A piece of a building: beside or above a road that passes through, or one of the blocks that a tower is made of. */
export interface BuildingPart {
  /** Metres above the ground where it begins: 0 on the ground, and higher where it spans a road or stands on another part. */
  readonly foot: number
  /** Metres above the ground where it ends. */
  readonly top: number
  readonly rings: readonly Coordinates[]
}

export interface Building {
  readonly kind: BuildingKind
  readonly source: BuildingSource
  readonly style: BuildingStyle
  /** Metres. 0 for ground that belongs to a famous place without a building: an open square, or a bridge on cables. */
  readonly height: number
  readonly heightEstimated: boolean
  /** A famous place with its own model. The detailed city leaves this one out. */
  readonly landmark: boolean
  readonly name: PlaceName | null
  readonly rings: readonly Coordinates[]
  /** Only for arches, gates, houses above a street and towers that the map shows in detail: what really stands there. */
  readonly parts?: readonly BuildingPart[]
}

/** Trees that somebody put on the map, one by one or as a row. */
export interface MappedTrees {
  readonly palms: Coordinates
  readonly leafy: Coordinates
}

/** A street lamp from the map. */
export interface Lamp {
  readonly x: number
  readonly y: number
  /** Metres from the ground to the light. */
  readonly height: number
  /** Where the arm points, in radians anticlockwise from east. */
  readonly turn: number
  /** Between two lanes, a second arm points the other way. */
  readonly double: boolean
}

export interface Tile {
  readonly tx: number
  readonly ty: number
  readonly roads: readonly RoadPiece[]
  readonly areas: readonly AreaPiece[]
  readonly buildings: readonly Building[]
  /** Raised pavements beside streets, already open at junctions. Each one is an outline and its holes. */
  readonly pavements: readonly (readonly Coordinates[])[]
  /** Raised strips between the two directions of a main street, and the middle of roundabouts. */
  readonly medians: readonly (readonly Coordinates[])[]
  readonly trees: MappedTrees
  readonly lamps: readonly Lamp[]
  /** Fences around parks, as lines. They end where somebody can enter. */
  readonly fences: readonly Coordinates[]
  /** Roads of other tiles that come close to the border. They are not drawn here, but walls must open for them. */
  readonly beyond: readonly RoadPiece[]
  /** The middle of every tram track. */
  readonly tracks: readonly Coordinates[]
}

/** What a tile without these things has. Tests and the overview use it. */
export const NOTHING_PLANTED: Pick<Tile, 'medians' | 'trees' | 'lamps' | 'fences'> = {
  medians: [],
  trees: { palms: [], leafy: [] },
  lamps: [],
  fences: [],
}

export const quantise = (metres: number): number => Math.round(metres * UNITS_PER_METRE)
export const tileKey = (tx: number, ty: number): string => `${tx}_${ty}`
export const tileIndex = (metres: number): number => Math.floor(metres / TILE_SIZE)

class ByteWriter {
  private bytes = new Uint8Array(4096)
  private length = 0

  byte(value: number): void {
    if (this.length === this.bytes.length) {
      const bigger = new Uint8Array(this.bytes.length * 2)
      bigger.set(this.bytes)
      this.bytes = bigger
    }
    this.bytes[this.length++] = value
  }

  unsigned(value: number): void {
    if (!Number.isInteger(value) || value < 0) {
      throw new RangeError(`Not a whole positive number: ${value}`)
    }
    let rest = value
    while (rest > 127) {
      this.byte((rest % 128) + 128)
      rest = Math.floor(rest / 128)
    }
    this.byte(rest)
  }

  signed(value: number): void {
    this.unsigned(value < 0 ? -value * 2 - 1 : value * 2)
  }

  text(value: string): void {
    const encoded = new TextEncoder().encode(value)
    this.unsigned(encoded.length)
    encoded.forEach((b) => this.byte(b))
  }

  finish(): Uint8Array<ArrayBuffer> {
    return this.bytes.slice(0, this.length)
  }
}

class ByteReader {
  private offset = 0
  private readonly bytes: Uint8Array

  constructor(bytes: Uint8Array) {
    this.bytes = bytes
  }

  byte(): number {
    const value = this.bytes[this.offset++]
    if (value === undefined) throw new RangeError('Tile data ended too early')
    return value
  }

  unsigned(): number {
    let value = 0
    let factor = 1
    for (;;) {
      const b = this.byte()
      value += (b & 127) * factor
      if (b < 128) return value
      factor *= 128
    }
  }

  signed(): number {
    const value = this.unsigned()
    return value % 2 === 1 ? -(value + 1) / 2 : value / 2
  }

  text(): string {
    const length = this.unsigned()
    const value = new TextDecoder().decode(this.bytes.subarray(this.offset, this.offset + length))
    this.offset += length
    return value
  }

  get done(): boolean {
    return this.offset === this.bytes.length
  }
}

interface Cursor {
  x: number
  y: number
}

function writePoints(out: ByteWriter, points: Coordinates, cursor: Cursor): void {
  out.unsigned(points.length / 2)
  for (let i = 0; i < points.length; i += 2) {
    const x = quantise(points[i] ?? 0)
    const y = quantise(points[i + 1] ?? 0)
    out.signed(x - cursor.x)
    out.signed(y - cursor.y)
    cursor.x = x
    cursor.y = y
  }
}

function readPoints(input: ByteReader, cursor: Cursor): number[] {
  const count = input.unsigned()
  const points: number[] = []
  for (let i = 0; i < count; i++) {
    cursor.x += input.signed()
    cursor.y += input.signed()
    points.push(cursor.x / UNITS_PER_METRE, cursor.y / UNITS_PER_METRE)
  }
  return points
}

function writeHeights(out: ByteWriter, heights: readonly number[]): void {
  let last = 0
  for (const height of heights) {
    const next = Math.round(height * HEIGHT_UNITS)
    out.signed(next - last)
    last = next
  }
}

function readHeights(input: ByteReader, count: number): number[] {
  let last = 0
  return Array.from({ length: count }, () => {
    last += input.signed()
    return last / HEIGHT_UNITS
  })
}

const bits = (...values: boolean[]): number =>
  values.reduce((sum, on, i) => sum + (on ? 2 ** i : 0), 0)
/** Flags take the lower six bits of the byte that describes a road, and the kind of shops the upper two. */
const ROAD_FLAGS = 64
/** The kind of a road takes the lower five bits of its byte, and its finish the rest. */
const KIND_CODES = 32
/** The source and the estimated height take the lower three bits of a building's byte, then come style, parts and landmark. */
const BUILDING_FLAGS = 8
const PARTS_FLAG = 64
const LANDMARK_FLAG = 128
/** A lamp keeps its direction in this many steps for a full turn. */
const TURN_STEPS = 128
const bit = (value: number, index: number): boolean => (value & (1 << index)) !== 0

function pick<T>(list: readonly T[], index: number): T {
  const value = list[index]
  if (value === undefined) throw new RangeError(`Unknown code ${index}`)
  return value
}

const startCursor = (tx: number, ty: number): Cursor => ({
  x: tx * TILE_SIZE * UNITS_PER_METRE,
  y: ty * TILE_SIZE * UNITS_PER_METRE,
})

export function encodeTile(tile: Tile): Uint8Array<ArrayBuffer> {
  const names: PlaceName[] = []
  const indexes = new Map<string, number>()
  const nameIndex = (name: PlaceName | null): number => {
    if (!name) return 0
    const key = `${name.ar}\n${name.en}`
    let index = indexes.get(key)
    if (index === undefined) {
      names.push(name)
      index = names.length
      indexes.set(key, index)
    }
    return index
  }

  const body = new ByteWriter()
  const cursor = startCursor(tile.tx, tile.ty)
  const writeRings = (rings: readonly Coordinates[]): void => {
    body.unsigned(rings.length)
    rings.forEach((ring) => writePoints(body, ring, cursor))
  }

  const writeRoad = (road: RoadPiece): void => {
    body.byte(
      ROAD_KINDS.indexOf(road.kind) + ROAD_FINISHES.indexOf(road.finish ?? 'plain') * KIND_CODES,
    )
    body.byte(
      bits(
        road.oneway,
        road.bridge,
        road.tunnel,
        road.link,
        road.restricted,
        road.heights !== null,
      ) +
        SHOP_STREETS.indexOf(road.shops) * ROAD_FLAGS,
    )
    body.signed(road.level)
    body.unsigned(Math.round(road.width * 10))
    body.unsigned(nameIndex(road.name))
    writePoints(body, road.points, cursor)
    if (road.heights) writeHeights(body, road.heights)
  }

  body.unsigned(tile.roads.length)
  tile.roads.forEach(writeRoad)
  body.unsigned(tile.areas.length)
  for (const area of tile.areas) {
    body.byte(AREA_KINDS.indexOf(area.kind))
    body.unsigned(nameIndex(area.name))
    writeRings(area.rings)
  }
  body.unsigned(tile.buildings.length)
  for (const building of tile.buildings) {
    body.byte(BUILDING_KINDS.indexOf(building.kind))
    body.byte(
      BUILDING_SOURCES.indexOf(building.source) * 2 +
        (building.heightEstimated ? 1 : 0) +
        BUILDING_STYLES.indexOf(building.style) * BUILDING_FLAGS +
        (building.parts ? PARTS_FLAG : 0) +
        (building.landmark ? LANDMARK_FLAG : 0),
    )
    body.unsigned(Math.round(building.height * 10))
    body.unsigned(nameIndex(building.name))
    writeRings(building.rings)
    if (!building.parts) continue
    body.unsigned(building.parts.length)
    for (const { foot, top, rings } of building.parts) {
      body.unsigned(Math.round(foot * 10))
      body.unsigned(Math.round(top * 10))
      writeRings(rings)
    }
  }
  body.unsigned(tile.pavements.length)
  tile.pavements.forEach(writeRings)
  body.unsigned(tile.medians.length)
  tile.medians.forEach(writeRings)
  writePoints(body, tile.trees.palms, cursor)
  writePoints(body, tile.trees.leafy, cursor)
  body.unsigned(tile.lamps.length)
  for (const { x, y, height, turn, double } of tile.lamps) {
    writePoints(body, [x, y], cursor)
    body.unsigned(Math.round(height * 10))
    const steps = Math.round((turn / (2 * Math.PI)) * TURN_STEPS)
    body.byte((((steps % TURN_STEPS) + TURN_STEPS) % TURN_STEPS) + (double ? TURN_STEPS : 0))
  }
  writeRings(tile.fences)
  body.unsigned(tile.beyond.length)
  tile.beyond.forEach(writeRoad)
  writeRings(tile.tracks)

  const out = new ByteWriter()
  out.byte(TILE_FORMAT_VERSION)
  out.signed(tile.tx)
  out.signed(tile.ty)
  out.unsigned(names.length)
  for (const name of names) {
    out.text(name.ar)
    out.text(name.en)
  }
  body.finish().forEach((b) => out.byte(b))
  return out.finish()
}

export function decodeTile(bytes: Uint8Array): Tile {
  const input = new ByteReader(bytes)
  const version = input.byte()
  if (version !== TILE_FORMAT_VERSION) throw new Error(`Tile format ${version} is not supported`)
  const tx = input.signed()
  const ty = input.signed()
  const names = Array.from({ length: input.unsigned() }, (): PlaceName => ({
    ar: input.text(),
    en: input.text(),
  }))
  const readName = (): PlaceName | null => {
    const index = input.unsigned()
    return index === 0 ? null : pick(names, index - 1)
  }
  const cursor = startCursor(tx, ty)
  const readRings = (): number[][] =>
    Array.from({ length: input.unsigned() }, () => readPoints(input, cursor))

  const readRoad = (): RoadPiece => {
    const look = input.byte()
    const kind = pick(ROAD_KINDS, look % KIND_CODES)
    const finish = pick(ROAD_FINISHES, Math.floor(look / KIND_CODES))
    const flags = input.byte()
    const level = input.signed()
    const width = input.unsigned() / 10
    const name = readName()
    const points = readPoints(input, cursor)
    return {
      kind,
      oneway: bit(flags, 0),
      bridge: bit(flags, 1),
      tunnel: bit(flags, 2),
      link: bit(flags, 3),
      restricted: bit(flags, 4),
      shops: pick(SHOP_STREETS, Math.floor(flags / ROAD_FLAGS)),
      ...(finish !== 'plain' && { finish }),
      level,
      width,
      name,
      points,
      heights: bit(flags, 5) ? readHeights(input, points.length / 2) : null,
    }
  }
  const roads = Array.from({ length: input.unsigned() }, readRoad)
  const areas = Array.from({ length: input.unsigned() }, (): AreaPiece => ({
    kind: pick(AREA_KINDS, input.byte()),
    name: readName(),
    rings: readRings(),
  }))
  const readPart = (): BuildingPart => ({
    foot: input.unsigned() / 10,
    top: input.unsigned() / 10,
    rings: readRings(),
  })
  const readLamp = (): Lamp => {
    const [x = 0, y = 0] = readPoints(input, cursor)
    const height = input.unsigned() / 10
    const code = input.byte()
    const turn = ((code % TURN_STEPS) / TURN_STEPS) * 2 * Math.PI
    return { x, y, height, turn, double: code >= TURN_STEPS }
  }
  const buildings = Array.from({ length: input.unsigned() }, (): Building => {
    const kind = pick(BUILDING_KINDS, input.byte())
    const origin = input.byte()
    return {
      kind,
      source: pick(BUILDING_SOURCES, (origin % BUILDING_FLAGS) >> 1),
      style: pick(BUILDING_STYLES, Math.floor((origin % PARTS_FLAG) / BUILDING_FLAGS)),
      landmark: origin >= LANDMARK_FLAG,
      heightEstimated: (origin & 1) === 1,
      height: input.unsigned() / 10,
      name: readName(),
      rings: readRings(),
      ...((origin & PARTS_FLAG) !== 0 && {
        parts: Array.from({ length: input.unsigned() }, readPart),
      }),
    }
  })
  const pavements = Array.from({ length: input.unsigned() }, readRings)
  const medians = Array.from({ length: input.unsigned() }, readRings)
  const trees = { palms: readPoints(input, cursor), leafy: readPoints(input, cursor) }
  const lamps = Array.from({ length: input.unsigned() }, readLamp)
  const fences = readRings()
  const beyond = Array.from({ length: input.unsigned() }, readRoad)
  const tracks = readRings()
  if (!input.done) throw new Error('Tile has unread data')
  return {
    tx,
    ty,
    roads,
    areas,
    buildings,
    pavements,
    medians,
    trees,
    lamps,
    fences,
    beyond,
    tracks,
  }
}
