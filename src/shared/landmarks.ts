import type { Coordinates } from './tile.ts'

/** A dome or a minaret that somebody drew on the map. */
export interface RoundPart {
  readonly x: number
  readonly y: number
  readonly radius: number
  readonly tower: boolean
}

/** The deck of a bridge that has its own model, from abutment to abutment. Its road belongs to the streets. */
export interface BridgeDeck {
  /** The middle of the deck in world metres, a point every few metres, and the height of the road there. */
  readonly points: Coordinates
  readonly heights: readonly number[]
  /** Half of the width that the road needs. Footpaths come on top. */
  readonly half: number
  /** Metres from one pier to the next. The first and the last one end at an abutment. */
  readonly spans: readonly number[]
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
  /**
   * Metres from its edge where its card appears: more than usual when no street comes close, and less when something
   * more important stands beside it.
   */
  readonly greet?: number
  /** The middle of old city walls or of a fence that belong to it, as lines in world metres. */
  readonly walls?: readonly Coordinates[]
  /** The paved ground between its buildings, in world metres. */
  readonly court?: Coordinates
  /** Only for bridges. */
  readonly deck?: BridgeDeck
  /** The largest first. */
  readonly rounds: readonly RoundPart[]
}

/** Metres from the middle of a bridge to its ends. Other places are small enough to count from their middle. */
export const reachOf = ({ deck }: LandmarkSite): number =>
  deck ? deck.spans.reduce((sum, span) => sum + span, 0) / 2 : 0
