import { CLICK } from '@/config/ride.ts'
import type { SegmentGrid } from './segment-grid.ts'
import { spotOnRoad, type CityTerrain, type RoadSpot } from './terrain.ts'

/** A line of sight from the camera through one pixel. */
export interface Sight {
  readonly eye: Place
  /** Its length is 1. */
  readonly direction: Place
  /** Size of one pixel in a distance of one metre. */
  readonly pixel: number
}
interface Place {
  readonly x: number
  readonly y: number
  readonly up: number
}

export interface Pick extends RoadSpot {
  /** False for a street that was only seen from far away. Then the detailed map has to find the spot again. */
  readonly exact: boolean
}

interface Sources {
  readonly terrain: CityTerrain
  /** Main streets of the whole city, for looking from high up. */
  readonly farStreets: () => SegmentGrid | null
  /** True when the detailed city is there. */
  readonly isDetailed: (x: number, y: number) => boolean
  readonly roofAt: (x: number, y: number) => number
}

/** Finds the street under the mouse or a finger. */
export class StreetPicker {
  private readonly sources: Sources

  constructor(sources: Sources) {
    this.sources = sources
  }

  /** `reach` is how many pixels beside a street still count. `heading` decides in the middle of a street. */
  pick({ eye, direction, pixel }: Sight, reach: number, heading: number): Pick | null {
    // Along the horizon every pixel covers whole districts.
    if (direction.up > -CLICK.flattest) return null
    const { terrain, farStreets, isDetailed, roofAt } = this.sources
    const at = (metres: number): Place => ({
      x: eye.x + direction.x * metres,
      y: eye.y + direction.y * metres,
      up: eye.up + direction.up * metres,
    })
    const level = eye.up / -direction.up
    const tolerance = Math.max(CLICK.beside, reach * pixel * level)
    const ground = at(level)
    if (!isDetailed(ground.x, ground.y)) {
      const streets = farStreets()
      const spot = streets && spotOnRoad([streets], ground, tolerance, heading, Infinity)
      return spot && { ...spot, exact: false }
    }
    const metres = this.meetGround(at, level, direction.up)
    const place = at(metres)
    if (metres > terrain.firstWall(eye, direction, metres)) return null
    if (roofAt(place.x, place.y) > place.up + 2) return null
    const spot = terrain.streetAt(place, tolerance, heading)
    return spot && { ...spot, exact: true }
  }

  /** How far away the line of sight meets a bridge, the ground or the bottom of an underpass. */
  private meetGround(at: (metres: number) => Place, level: number, down: number): number {
    const { terrain } = this.sources
    const isBelow = (metres: number): boolean => {
      const { x, y, up } = at(metres)
      return up <= terrain.footing(x, y, up).height
    }
    const step = CLICK.layer / -down
    let above = Math.max(0, level - CLICK.highestBridge / -down)
    const lowest = level + CLICK.deepest / -down
    while (above < lowest && !isBelow(above + step)) above += step
    let below = above + step
    for (let i = 0; i < 5; i++) {
      const middle = (above + below) / 2
      if (isBelow(middle)) below = middle
      else above = middle
    }
    return below
  }
}
