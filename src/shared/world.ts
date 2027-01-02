/** The JSON files that describe the whole city. The pipeline writes them and the game reads them. */
import type { PlaceName } from './tile.ts'

export interface TileRun {
  /** Row number, first tile in the row and number of tiles in a row without gaps. */
  readonly ty: number
  readonly tx: number
  readonly count: number
}

/** A small picture of the whole city from far away: how much of every square is covered by buildings. */
export interface Fabric {
  /** Size of one square in metres. */
  readonly cell: number
  /** World position of the north-west corner. */
  readonly west: number
  readonly north: number
  /** One byte per square, row by row from north to south. 0 is empty and FABRIC_FULL is fully built. */
  readonly columns: number
  readonly rows: number
}
export const FABRIC_FULL = 8

/** A row of large squares of the far city, like TileRun. */
export interface ChunkRun {
  readonly cy: number
  readonly cx: number
  readonly count: number
}

export interface Manifest {
  readonly formatVersion: number
  /** Changes whenever the city changes. Files live in a folder with this name, so browsers can keep them for good. */
  readonly build: string
  readonly tileSize: number
  readonly mapDate: string
  readonly tiles: readonly TileRun[]
  readonly fabric: Fabric
  readonly far: readonly ChunkRun[]
}

export interface Municipality extends PlaceName {
  readonly id: string
  readonly side: 'rusafa' | 'karkh'
  readonly label: readonly [number, number]
  readonly shapes: readonly (readonly (readonly number[])[])[]
}

export interface Neighbourhood extends PlaceName {
  readonly municipality: string
  /** True when the municipality is our estimate. */
  readonly estimated: boolean
  readonly label: readonly [number, number]
  readonly shapes: readonly (readonly (readonly number[])[])[]
}

export interface AreaName extends PlaceName {
  readonly x: number
  readonly y: number
  readonly radius: number
}

export interface Districts {
  readonly municipalities: readonly Municipality[]
  readonly neighbourhoods: readonly Neighbourhood[]
  readonly areaNames: readonly AreaName[]
}

export interface StartingPlace extends PlaceName {
  readonly id: string
  readonly default: boolean
  readonly x: number
  readonly y: number
  /** Direction to face, in degrees clockwise from north. */
  readonly heading: number
  readonly municipality: string
  /** The ride begins right here, even on a small road where no other ride begins. Only from there you see the place. */
  readonly exact?: true
  /** The place stands beside the street, so the rider looks along `heading` first, and forward after riding off. */
  readonly aside?: true
}

/** A real traffic light, for the traffic that comes from one direction. */
export interface TrafficSignal {
  /** On the line of the street, not at the pole. */
  readonly x: number
  readonly y: number
  /** Where the traffic goes that it is for, in radians clockwise from north. */
  readonly heading: number
  /** Half the width of the street in metres. */
  readonly half: number
  /** Lights of one crossing change together. */
  readonly crossing: number
  /** Streets of the same phase have green at the same time. */
  readonly phase: 0 | 1
}
