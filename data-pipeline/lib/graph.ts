/** The road network as junctions and connections. Used to choose good starting places and to check the map. */
export interface GraphRoad {
  readonly refs: readonly string[]
  /** x0, y0, x1, y1, … matching refs. */
  readonly points: readonly number[]
  readonly named: boolean
  /** False on bridges, in tunnels and on motorways: part of the network, but not a place to start. */
  readonly canStart: boolean
  /** A main street, better for a first impression than a side alley. */
  readonly main: boolean
}

export interface GraphNode {
  readonly x: number
  readonly y: number
  /** Places you can ride to directly from here. */
  readonly next: Set<string>
  named: boolean
  canStart: boolean
  main: boolean
}

export function buildGraph(roads: readonly GraphRoad[]): Map<string, GraphNode> {
  const nodes = new Map<string, GraphNode>()
  const node = (road: GraphRoad, i: number): GraphNode => {
    const id = road.refs[i] as string
    let found = nodes.get(id)
    if (!found) {
      found = {
        x: road.points[i * 2] as number,
        y: road.points[i * 2 + 1] as number,
        next: new Set(),
        named: false,
        canStart: true,
        main: false,
      }
      nodes.set(id, found)
    }
    if (road.named) found.named = true
    if (road.main) found.main = true
    if (!road.canStart) found.canStart = false
    return found
  }
  for (const road of roads) {
    for (let i = 0; i + 1 < road.refs.length; i++) {
      const a = node(road, i)
      const b = node(road, i + 1)
      a.next.add(road.refs[i + 1] as string)
      b.next.add(road.refs[i] as string)
    }
  }
  return nodes
}

/** The biggest group of roads that all connect to each other. */
export function largestComponent(nodes: ReadonlyMap<string, GraphNode>): Set<string> {
  const seen = new Set<string>()
  let largest = new Set<string>()
  for (const start of nodes.keys()) {
    if (seen.has(start)) continue
    const group = new Set([start])
    const queue = [start]
    for (let id = queue.pop(); id !== undefined; id = queue.pop()) {
      for (const next of nodes.get(id)?.next ?? []) {
        if (group.has(next)) continue
        group.add(next)
        queue.push(next)
      }
    }
    group.forEach((id) => seen.add(id))
    if (group.size > largest.size) largest = group
  }
  return largest
}
