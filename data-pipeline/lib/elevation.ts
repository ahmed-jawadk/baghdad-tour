/**
 * Gives roads a height.
 *
 * The map only says that a road is "one level up" or "one level down". A bridge would then float and a tunnel would
 * start with a cliff. Here every bridge and tunnel gets a real height, and the roads next to it become smooth ramps.
 * It works on the whole network at once, so two tiles always agree about the height of the road between them.
 */
export interface ElevationRoad {
  readonly id: string
  /** Junction ids matching the points. Roads that share an id are connected there. */
  readonly refs: readonly string[]
  readonly points: readonly number[]
  /** Height of a bridge above the ground, or of a tunnel below it (negative). 0 for normal roads. */
  readonly target: number
  /** Footbridges have stairs, so they may climb much faster. */
  readonly stairs: boolean
}

export interface RaisedLine {
  /** The same line with extra points on the ramps. */
  readonly points: readonly number[]
  readonly heights: readonly number[]
}

/** Metres up per metre forward: what we like, and the steepest we accept when there is little room. */
const SLOPE = { gentle: 0.05, steep: 0.1, stairs: 0.45 } as const
/** Distance between extra points on a ramp. Points on a straight slope are left out again. */
const STEP = 8
/** A sunken road between two tunnels stays down when the gap is shorter than this. */
const STAYS_DOWN = 170
/** A bridge at least this many ramps long can climb on the bridge itself, and leave the crossing at its end flat. */
const LONG_BRIDGE = 5
const FLAT = 0.05

interface Edge {
  readonly a: string
  readonly b: string
  readonly length: number
  readonly road: ElevationRoad
  target: number
}

/** Something that changes the height nearby: a ramp that starts here and fades out. */
interface Pull {
  readonly source: string
  /** Works only on edges with this target: 0 for the roads next to a bridge, otherwise the bridge itself. */
  readonly target: number
  readonly height: number
  readonly reach: number
  readonly distance: number
}

const lowest = (heights: readonly number[]): number =>
  heights.reduce((best, h) => (Math.abs(h) < Math.abs(best) ? h : best))

export function raiseRoads(roads: readonly ElevationRoad[]): Map<string, RaisedLine> {
  const edges: Edge[][] = roads.map((road) =>
    road.refs.slice(0, -1).map((a, i) => ({
      a,
      b: road.refs[i + 1] as string,
      length: Math.hypot(
        (road.points[i * 2 + 2] as number) - (road.points[i * 2] as number),
        (road.points[i * 2 + 3] as number) - (road.points[i * 2 + 1] as number),
      ),
      road,
      target: road.target,
    })),
  )
  const around = new Map<string, Edge[]>()
  for (const edge of edges.flat()) {
    for (const node of [edge.a, edge.b]) {
      const list = around.get(node)
      if (list) list.push(edge)
      else around.set(node, [edge])
    }
  }
  const at = (node: string): readonly Edge[] => around.get(node) ?? []
  const other = (edge: Edge, node: string): string => (edge.a === node ? edge.b : edge.a)

  /** Total length of the bridge or tunnel that this edge belongs to. */
  const spans = new Map<Edge, number>()
  for (const start of edges.flat()) {
    if (start.target === 0 || spans.has(start)) continue
    const group = new Set([start])
    for (const edge of group)
      for (const node of [edge.a, edge.b])
        for (const next of at(node)) if (next.target !== 0) group.add(next)
    const total = [...group].reduce((sum, edge) => sum + edge.length, 0)
    group.forEach((edge) => spans.set(edge, total))
  }

  /** Height where a bridge or tunnel meets something else, or null in the middle of normal roads. */
  const jointHeight = (node: string): number | null => {
    const raised = at(node).filter((e) => e.target !== 0)
    if (raised.length === 0) return null
    const ground = at(node).filter((e) => e.target === 0)
    const targets = raised.map((e) => e.target)
    if (targets.some((t) => t > 0) && targets.some((t) => t < 0)) return 0
    const height = lowest(targets)
    if (raised.some((e) => e.road.stairs) && ground.some((e) => !e.road.stairs)) return 0
    const span = Math.max(...raised.map((e) => spans.get(e) ?? 0))
    if (height > 0 && ground.length >= 2 && span > (LONG_BRIDGE * height) / SLOPE.gentle) return 0
    return height
  }

  /** Follows a road away from a joint until it meets a crossing or another joint. */
  const walk = (from: string, first: Edge): { path: Edge[]; length: number; end: string } => {
    const path = [first]
    let [end, length] = [other(first, from), first.length]
    while (length < 400) {
      const next = at(end).filter((e) => e !== path.at(-1))
      if (next.length !== 1 || next[0]?.target !== 0) break
      path.push(next[0])
      length += next[0].length
      end = other(next[0], end)
    }
    return { path, length, end }
  }

  // The open part between two tunnels, such as the middle of Tahrir Square, stays at the height of the tunnels.
  for (const node of around.keys()) {
    const height = jointHeight(node)
    if (!height) continue
    for (const first of at(node).filter((e) => e.target === 0)) {
      const { path, length, end } = walk(node, first)
      const there = jointHeight(end)
      const limit = height < 0 ? STAYS_DOWN : (2 * height) / SLOPE.gentle
      if (end !== node && there && there > 0 === height > 0 && length < limit)
        path.forEach((edge) => (edge.target = lowest([height, there])))
    }
  }

  const pulls = new Map<string, Pull[]>()
  /** The height of a point where a bridge or tunnel meets another road, or null anywhere else. */
  const fixedHeight = (node: string): number | null =>
    new Set(at(node).map((e) => e.target)).size > 1 ? jointHeight(node) : null

  /**
   * Lets a height fade out in a straight line along connected roads of one sort.
   * When the ramp meets another fixed height on its way, it becomes steeper, so that it passes exactly through it.
   * All roads therefore agree about the height of every junction.
   */
  const spread = (
    source: string,
    target: number,
    height: number,
    { wanted, stairs }: { wanted: number; stairs: boolean },
  ): void => {
    const best = new Map([[source, 0]])
    const queue = [source]
    for (let node = queue.shift(); node !== undefined; node = queue.shift()) {
      const distance = best.get(node) as number
      if (distance >= wanted) continue
      for (const edge of at(node).filter((e) => e.target === target)) {
        const next = other(edge, node)
        const total = distance + edge.length
        if (total >= (best.get(next) ?? Infinity)) continue
        best.set(next, total)
        queue.push(next)
      }
    }
    let reach = wanted
    for (const [node, distance] of best) {
      if (node === source) continue
      // Stairs must reach the ground before a road for vehicles begins.
      const street = stairs && at(node).some((e) => !e.road.stairs)
      const fixed = fixedHeight(node) ?? (street ? target : null)
      if (fixed === null) continue
      const drop = 1 - (fixed - target) / height
      if (drop > 0) reach = Math.min(reach, Math.max(1, distance) / drop)
    }
    for (const [node, distance] of best) {
      const list = pulls.get(node) ?? []
      list.push({ source, target, height, reach, distance })
      pulls.set(node, list)
    }
  }
  const rampLength = (height: number, room: number, stairs: boolean): number => {
    const high = Math.abs(height)
    if (stairs) return high / SLOPE.stairs
    return Math.max(high / SLOPE.steep, Math.min(room, high / SLOPE.gentle))
  }
  const joints = [...around.keys()].filter((node) => at(node).some((e) => e.target !== 0))
  for (const node of joints) {
    const height = jointHeight(node) as number
    const ground = at(node).filter((e) => e.target === 0)
    if (height !== 0 && ground.length > 0) {
      const room = Math.max(...ground.map((edge) => walk(node, edge).length))
      const stairs = ground.every((e) => e.road.stairs)
      spread(node, 0, height, { wanted: rampLength(height, room, stairs), stairs })
    }
    // A bridge that is higher than its end comes down on the bridge itself.
    for (const target of new Set(at(node).map((e) => e.target))) {
      if (target === 0 || target === height) continue
      const stairs = at(node).some((e) => e.target === target && e.road.stairs)
      const missing = height - target
      spread(node, target, missing, {
        wanted: rampLength(missing, Infinity, stairs),
        stairs,
      })
    }
  }

  /** Height on an edge, `along` metres after its first end. */
  const heightOn = (edge: Edge, along: number): number => {
    const reachable = new Map<string, Pull>()
    for (const [node, extra] of [
      [edge.a, along],
      [edge.b, edge.length - along],
    ] as const) {
      for (const pull of pulls.get(node) ?? []) {
        const distance = pull.distance + extra
        if (
          pull.target === edge.target &&
          distance < (reachable.get(pull.source)?.distance ?? Infinity)
        )
          reachable.set(pull.source, { ...pull, distance })
      }
    }
    let [up, down] = [0, 0]
    for (const { height, reach, distance } of reachable.values()) {
      const value = height * Math.max(0, 1 - distance / reach)
      up = Math.max(up, value)
      down = Math.min(down, value)
    }
    return edge.target + up + down
  }

  const result = new Map<string, RaisedLine>()
  roads.forEach((road, r) => {
    const own = edges[r] ?? []
    if (!own.some((e) => e.target !== 0 || pulls.has(e.a) || pulls.has(e.b))) return
    const points: number[] = []
    const heights: number[] = []
    own.forEach((edge, i) => {
      const [ax, ay, bx, by] = road.points.slice(i * 2, i * 2 + 4) as [
        number,
        number,
        number,
        number,
      ]
      const parts = Math.max(1, Math.ceil(edge.length / STEP))
      const profile = Array.from({ length: parts + 1 }, (_, p) =>
        heightOn(edge, (edge.length * p) / parts),
      )
      const straight = profile.every(
        (h, p) =>
          Math.abs(
            h -
              (profile[0] as number) -
              (((profile[parts] as number) - (profile[0] as number)) * p) / parts,
          ) < 0.02,
      )
      for (let p = i === 0 ? 0 : 1; p <= parts; p++) {
        if (straight && p > 0 && p < parts) continue
        points.push(ax + ((bx - ax) * p) / parts, ay + ((by - ay) * p) / parts)
        heights.push(profile[p] as number)
      }
    })
    if (heights.some((h) => Math.abs(h) >= FLAT)) result.set(road.id, { points, heights })
  })
  return result
}
