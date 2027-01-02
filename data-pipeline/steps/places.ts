import { readFileSync } from 'node:fs'
import { lonLatToWorld } from '../../src/shared/geo.ts'
import type { AreaName, Districts, StartingPlace } from '../../src/shared/world.ts'
import { FILES } from '../config.ts'
import type { Database } from '../lib/db.ts'
import { quote } from '../lib/db.ts'
import { buildGraph, largestComponent, type GraphRoad } from '../lib/graph.ts'
import { log } from '../lib/log.ts'

interface PlaceInput {
  readonly id: string
  readonly ar: string
  readonly en: string
  readonly lat?: number
  readonly lon?: number
  readonly hood?: string
  /** What you look at, in degrees clockwise from north. Such a place may lie on a named street without a junction. */
  readonly heading?: number
  /** See StartingPlace. Its road may also be one without a name. */
  readonly exact?: boolean
  /** Its road belongs to the model of a famous place and is not on the map, so the position stays as it is written. */
  readonly onModel?: boolean
  /** See StartingPlace. Only a few metres of the street have this view, so the position stays as it is written. */
  readonly aside?: boolean
  readonly default?: boolean
}

type Rings = number[][][]

/** A main street may be this many metres further away and still win. */
const SIDE_STREET_PENALTY = 120
const ROUNDING = 10
const flatten = (ring: number[][]): number[] =>
  ring.slice(0, -1).flatMap((p) => p.map((v) => Math.round(v * ROUNDING) / ROUNDING))
const shapesOf = (geojson: string): number[][][] => {
  const shape = JSON.parse(geojson) as { type: string; coordinates: Rings | Rings[] }
  const polygons = (
    shape.type === 'MultiPolygon' ? shape.coordinates : [shape.coordinates]
  ) as Rings[]
  return polygons.map((rings) => rings.map(flatten))
}

export async function readDistricts(db: Database): Promise<Districts> {
  const shape =
    'ST_AsGeoJSON(ST_SimplifyPreserveTopology(g, 2)) AS shape, ST_X(ST_PointOnSurface(g)) AS x, ST_Y(ST_PointOnSurface(g)) AS y'
  interface ShapeRow {
    readonly ar: string
    readonly en: string
    readonly shape: string
    readonly x: number
    readonly y: number
  }
  const municipalities = await db.all<ShapeRow & { id: string; side: 'rusafa' | 'karkh' }>(
    `SELECT id, side, ar, en, ${shape} FROM municipalities ORDER BY id`,
  )
  const hoods = await db.all<ShapeRow & { municipality: string; basis: string }>(
    `SELECT ar, en, municipality, basis, ${shape} FROM hoods ORDER BY municipality, ar`,
  )
  const label = (row: ShapeRow): [number, number] => [Math.round(row.x), Math.round(row.y)]
  const names = JSON.parse(readFileSync(FILES.areaNames, 'utf8')) as {
    areas: { ar: string; en: string; lat: number; lon: number; radius: number }[]
  }
  return {
    municipalities: municipalities.map((m) => ({
      id: m.id,
      side: m.side,
      ar: m.ar,
      en: m.en,
      label: label(m),
      shapes: shapesOf(m.shape),
    })),
    neighbourhoods: hoods.map((h) => ({
      ar: h.ar,
      en: h.en,
      municipality: h.municipality,
      estimated: h.basis === 'neighbours',
      label: label(h),
      shapes: shapesOf(h.shape),
    })),
    areaNames: names.areas.map((a): AreaName => {
      const { x, y } = lonLatToWorld(a)
      return { ar: a.ar, en: a.en, x: Math.round(x), y: Math.round(y), radius: a.radius }
    }),
  }
}

/** Moves every starting place to the nearest named junction or street that connects to the rest of the city. */
export async function readStartingPlaces(db: Database): Promise<StartingPlace[]> {
  const rows = await db.all<{
    refs: string[]
    line: string
    named: boolean
    can_start: boolean
    main: boolean
  }>(`SELECT r.refs::VARCHAR[] AS refs, ST_AsGeoJSON(r.g) AS line, r.ar <> '' AS named, r.level = 0 AND r.kind <> 'motorway' AS can_start,
      r.kind IN ('primary', 'secondary', 'tertiary', 'pedestrian', 'promenade') AS main
    FROM roads r JOIN city c ON ST_Intersects(c.g, r.g) WHERE NOT r.restricted AND r.kind NOT IN ('path', 'track')`)
  const graph = buildGraph(
    rows.map((r): GraphRoad => ({
      refs: r.refs,
      named: r.named,
      canStart: r.can_start,
      main: r.main,
      points: (JSON.parse(r.line) as { coordinates: number[][] }).coordinates.flat(),
    })),
  )
  const connected = largestComponent(graph)
  log(
    `road network: ${connected.size} of ${graph.size} points are connected (${((100 * connected.size) / graph.size).toFixed(1)}%)`,
  )
  const spots = [...connected].flatMap((id) => {
    const node = graph.get(id)
    return node && node.canStart ? [node] : []
  })
  const named = spots.filter((node) => node.named)
  const junctions = named.filter((node) => node.next.size >= 3)

  const input = JSON.parse(readFileSync(FILES.startingPlaces, 'utf8')) as { places: PlaceInput[] }
  const result: StartingPlace[] = []
  for (const place of input.places) {
    let wanted: { x: number; y: number } | undefined
    if (place.lat !== undefined && place.lon !== undefined)
      wanted = lonLatToWorld({ lat: place.lat, lon: place.lon })
    else if (place.hood)
      [wanted] = await db.all<{ x: number; y: number }>(
        `SELECT ST_X(ST_PointOnSurface(g)) AS x, ST_Y(ST_PointOnSurface(g)) AS y FROM hoods WHERE ar = ${quote(place.hood)}`,
      )
    if (!wanted) throw new Error(`No position for starting place ${place.id}`)
    const { x, y } = wanted
    const distance = (n: { x: number; y: number }): number => Math.hypot(n.x - x, n.y - y)
    // An exact place names its own road, however small it is.
    const score = (n: (typeof spots)[number]): number =>
      distance(n) + (n.main || place.exact ? 0 : SIDE_STREET_PENALTY)
    const choices = place.exact ? spots : place.heading === undefined ? junctions : named
    const closest = choices.reduce((a, b) => (score(b) < score(a) ? b : a))
    const best = place.onModel || place.aside ? { ...closest, x, y } : closest
    // Face the neighbour that is furthest away: usually the longest clear view.
    const ahead = [...best.next]
      .flatMap((id) => graph.get(id) ?? [])
      .reduce((a, b) =>
        Math.hypot(b.x - best.x, b.y - best.y) > Math.hypot(a.x - best.x, a.y - best.y) ? b : a,
      )
    const [home] = await db.all<{ municipality: string }>(
      `SELECT municipality FROM hoods ORDER BY ST_Distance(g, ST_Point(${x}, ${y})) LIMIT 1`,
    )
    const moved = distance(best)
    if (moved > 150) log(`  check: ${place.en} moved ${Math.round(moved)} m to a junction`)
    result.push({
      id: place.id,
      ar: place.ar,
      en: place.en,
      default: place.default ?? false,
      x: Math.round(best.x * 10) / 10,
      y: Math.round(best.y * 10) / 10,
      heading:
        place.heading ??
        Math.round((Math.atan2(ahead.x - best.x, ahead.y - best.y) * 180) / Math.PI + 360) % 360,
      municipality: home?.municipality ?? '',
      ...(place.exact && { exact: true }),
      ...(place.aside && { aside: true }),
    })
  }
  return result
}
