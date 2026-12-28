import { STREET_LIFE, type StreetLife } from '@/config/traffic.ts'
import { ROAD_KINDS, type RoadKind } from '@/shared/tile.ts'
import type { TrafficSignal } from '@/shared/world.ts'
import { LINK, LINK_STRIDE, placeKey, POINT_STRIDE, rankOf, type RoadLinks } from './road-links.ts'

/** Somebody who wants to cross a junction. See right-of-way.ts. */
export interface Crosser {
  readonly crossings: readonly Crossing[]
  /** Metres that the front has driven along its own path. */
  readonly along: number
  readonly speed: number
  readonly half: number
  /** Standing at a red light, so nobody has to wait for it. */
  readonly held: boolean
  /** Seconds that it has stood in front of a junction. */
  readonly waited: number
}

/** One way through a junction. */
export interface Crossing {
  readonly node: RoadNode
  readonly from: Link
  readonly back: boolean
  /** Metres along the path where the junction begins and ends. */
  readonly enter: number
  readonly leave: number
  /** The way through, as a list of x and y. */
  readonly line: readonly number[]
}

export interface RoadNode {
  readonly key: number
  readonly x: number
  readonly y: number
  readonly links: Link[]
  /** Who is on the junction now, and who will reach it next. */
  readonly holders: Set<Crosser>
  readonly coming: Set<Crosser>
}

/** A light on a link, for traffic that goes along its points or, with `back`, against them. */
export interface LinkSignal extends TrafficSignal {
  readonly back: boolean
}

/** A piece of street from one junction to the next. */
export interface Link {
  /** x, y and height of every point, one after the other. */
  readonly points: Float32Array
  readonly length: number
  readonly half: number
  /** Metres to the left edge. Less than `half` where the other direction comes too close. */
  readonly left: number
  readonly kind: RoadKind
  readonly rank: number
  readonly life: StreetLife
  readonly oneway: boolean
  readonly shops: boolean
  /** A slip road or a turning lane between two bigger ones. */
  readonly side: boolean
  readonly from: RoadNode
  readonly to: RoadNode
  readonly middle: readonly [x: number, y: number]
  readonly signals: LinkSignal[]
}

/** Metres that a light may lie beside the line of its street. */
const SIGNAL_REACH = 1
/** A light this close to the start of a link belongs to the link before it. */
const SIGNAL_START = 1.5

/** The streets of all tiles on screen, joined to one network. */
export class RoadNet {
  private readonly nodes = new Map<number, RoadNode>()
  private readonly tiles = new Map<
    string,
    { readonly links: Link[]; readonly tracks: RoadLinks['tracks'] }
  >()
  private readonly signals: () => readonly TrafficSignal[]
  /** Counts up whenever tiles come or go. */
  version = 0

  constructor(signals: () => readonly TrafficSignal[]) {
    this.signals = signals
  }

  get links(): readonly Link[] {
    return [...this.tiles.values()].flatMap(({ links }) => links)
  }

  get tracks(): RoadLinks['tracks'] {
    return [...this.tiles.values()].flatMap(({ tracks }) => tracks)
  }

  add(key: string, { links: info, points, tracks }: RoadLinks): void {
    const links: Link[] = []
    for (let i = 0; i < info.length; i += LINK_STRIDE) {
      const [first = 0, count = 0, half = 0, left = 0, kind = 0, code = 0] = info.subarray(
        i,
        i + LINK_STRIDE,
      )
      const name = ROAD_KINDS[kind]
      const life = name && STREET_LIFE[name]
      if (!name || !life) continue
      const own = points.subarray(first * POINT_STRIDE, (first + count) * POINT_STRIDE)
      const [length, middle] = measure(own)
      if (length < 0.5) continue
      const link: Link = {
        ...{ points: own, length, middle, half, left, kind: name, rank: rankOf(kind), life },
        oneway: (code & LINK.oneway) !== 0,
        shops: (code & LINK.shops) !== 0,
        side: (code & LINK.side) !== 0,
        from: this.node(own[0] ?? 0, own[1] ?? 0),
        to: this.node(own.at(-3) ?? 0, own.at(-2) ?? 0),
        signals: [],
      }
      link.from.links.push(link)
      if (link.to !== link.from) link.to.links.push(link)
      links.push(link)
    }
    for (const signal of this.signals()) for (const link of links) attach(link, signal)
    this.tiles.set(key, { links, tracks })
    this.version++
  }

  remove(key: string): void {
    const tile = this.tiles.get(key)
    if (!tile) return
    this.tiles.delete(key)
    for (const link of tile.links)
      for (const node of new Set([link.from, link.to])) {
        node.links.splice(node.links.indexOf(link), 1)
        if (node.links.length === 0) this.nodes.delete(node.key)
      }
    this.version++
  }

  private node(x: number, y: number): RoadNode {
    const key = placeKey(x, y)
    let node = this.nodes.get(key)
    if (!node) {
      node = { key, x, y, links: [], holders: new Set(), coming: new Set() }
      this.nodes.set(key, node)
    }
    return node
  }
}

function measure(points: Float32Array): [length: number, middle: [number, number]] {
  let length = 0
  for (let i = POINT_STRIDE; i < points.length; i += POINT_STRIDE)
    length += Math.hypot(
      (points[i] ?? 0) - (points[i - 3] ?? 0),
      (points[i + 1] ?? 0) - (points[i - 2] ?? 0),
    )
  const half = Math.floor(points.length / POINT_STRIDE / 2) * POINT_STRIDE
  const before = Math.max(0, half - POINT_STRIDE)
  return [
    length,
    [
      ((points[half] ?? 0) + (points[before] ?? 0)) / 2,
      ((points[half + 1] ?? 0) + (points[before + 1] ?? 0)) / 2,
    ],
  ]
}

/** Gives a light to the link that leads up to it. */
function attach(link: Link, signal: TrafficSignal): void {
  const { points, length } = link
  if (Math.hypot(link.middle[0] - signal.x, link.middle[1] - signal.y) > length + 1) return
  let along = 0
  for (let i = POINT_STRIDE; i < points.length; i += POINT_STRIDE) {
    const [ax, ay] = [points[i - 3] ?? 0, points[i - 2] ?? 0]
    const [dx, dy] = [(points[i] ?? 0) - ax, (points[i + 1] ?? 0) - ay]
    const piece = Math.hypot(dx, dy) || 1
    const t = Math.max(0, Math.min(1, ((signal.x - ax) * dx + (signal.y - ay) * dy) / piece ** 2))
    if (Math.hypot(ax + dx * t - signal.x, ay + dy * t - signal.y) < SIGNAL_REACH) {
      const same = (dx * Math.sin(signal.heading) + dy * Math.cos(signal.heading)) / piece
      const at = along + t * piece
      if (same > 0.7 && at > SIGNAL_START) {
        link.signals.push({ ...signal, back: false })
        return
      }
      if (same < -0.7 && !link.oneway && length - at > SIGNAL_START) {
        link.signals.push({ ...signal, back: true })
        return
      }
    }
    along += piece
  }
}
