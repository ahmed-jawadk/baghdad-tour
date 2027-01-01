import type { Stuff } from '../stuff.ts'

/** Everything that makes one of the steel bridges over the Tigris different from the next. Metres, above the road. */
export interface BridgeDesign {
  readonly girder: {
    /** How far the steel reaches below the road: in the middle of a span, at a pier and at the ends of the bridge. */
    readonly middle: number
    readonly pier: number
    readonly end: number
    /** More girders between the two outer ones, as shares of the distance from the middle. */
    readonly inner: readonly number[]
  }
  /** Metres between two ribs. Every rib carries a post of the railing. */
  readonly ribs: number
  /** Width of the footpaths, on the left and on the right when you come from the first abutment. */
  readonly paths: readonly [left: number, right: number]
  /** How far the beam along the outer edge of the footpath reaches down. */
  readonly edge: number
  readonly railing: 'diamonds' | 'bars'
  readonly pier: {
    /** Half of its thickness. */
    readonly half: number
    /** Rings of concrete around it, or fine lines like masonry. */
    readonly look: 'rings' | 'lines'
  }
  readonly lamp: 'arms' | 'lanterns'
  /** Two colours in turns along the kerb on one side, as on جسر الأحرار. */
  readonly kerb?: { readonly side: -1 | 1; readonly colours: readonly [Stuff, Stuff] }
  readonly stuff: {
    readonly steel: Stuff
    /** Ribs, flanges and everything in the shade below the deck. */
    readonly shade: Stuff
    /** The beam along the edge, posts and rails. */
    readonly trim: Stuff
    readonly fence: Stuff
    readonly pier: Stuff
    readonly post: Stuff
  }
}

/** The steel deck of the road reaches this far beside the middle. The same edge as in railings.ts. */
export interface Deck {
  /** Half of the road, and half of the slab that carries it. */
  readonly road: number
  readonly slab: number
  /** Metres along the bridge where the piers stand. */
  readonly piers: readonly number[]
}
