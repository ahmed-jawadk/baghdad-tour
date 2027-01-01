import type { Coordinates } from './tile.ts'

/** A dome or a minaret that somebody drew on the map. */
export interface RoundPart {
  readonly x: number
  readonly y: number
  readonly radius: number
  readonly tower: boolean
}

/** Where a famous place stands on the map. Its model takes its size and direction from here. */
export interface LandmarkSite {
  readonly id: string
  /** The middle of its first shape, in world metres. */
  readonly x: number
  readonly y: number
  /** Height of the bridge that it stands on, in metres. 0 for all others. */
  readonly up: number
  /** Outlines with their holes. Empty for a statue that is only a point on the map. */
  readonly shapes: readonly (readonly Coordinates[])[]
  /** Metres around the middle that the model fills, where the map has no building. 0 for all others. */
  readonly clear: number
  /** Metres from its edge where its card appears, when no street comes as close as the usual distance. */
  readonly greet?: number
  /** The largest first. */
  readonly rounds: readonly RoundPart[]
}
