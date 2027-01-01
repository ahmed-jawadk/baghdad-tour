/** The graves of a large cemetery. The picture and the motorcycle both read the same list. */
import { PAVEMENT_WIDTH, ROAD_RANK } from '@/config/city.ts'
import { CEMETERY, GRAVES_LIE } from '@/config/cemetery.ts'
import { distanceToLine, insideShape } from '@/engine/world/geometry.ts'
import type { Tree } from '@/engine/world/planting.ts'
import { seededRandom, seedFromPosition } from '@/shared/random.ts'
import type { Coordinates, RoadPiece, Tile } from '@/shared/tile.ts'
import type { BoxWriter } from './box-writer.ts'
import { rgb } from './mesh-writer.ts'

export interface Grave {
  readonly x: number
  readonly y: number
  /** The direction of its long side, in radians anticlockwise from east. */
  readonly turn: number
  readonly long: number
  readonly wide: number
  readonly high: number
  /** From 0 to 1. Chooses its colours and its headstone. */
  readonly kind: number
}

const between = ([low, high]: readonly [number, number], share: number): number =>
  low + (high - low) * share

/** The rectangle around a list of points, `margin` metres larger on every side. */
function rectangleOf(points: Coordinates, margin: number): (x: number, y: number) => boolean {
  const [xs, ys] = [0, 1].map((axis) => points.filter((_, i) => i % 2 === axis)) as [
    number[],
    number[],
  ]
  const [west, east] = [Math.min(...xs) - margin, Math.max(...xs) + margin]
  const [south, north] = [Math.min(...ys) - margin, Math.max(...ys) + margin]
  return (x, y) => x > west && x < east && y > south && y < north
}

/** Answers quickly whether a place is too close to a street, a wall or a tree. */
function obstacles(
  { buildings }: Tile,
  roads: readonly RoadPiece[],
  trees: readonly Tree[],
): (x: number, y: number) => boolean {
  const { road: beside, wall, trunk } = CEMETERY.free
  const streets = roads
    .filter(({ level }) => level >= 0)
    .map(({ points, width, kind }) => {
      const pavement = ROAD_RANK[kind] >= ROAD_RANK.street ? PAVEMENT_WIDTH : 0
      const reach = width / 2 + pavement + beside
      return { points, reach, near: rectangleOf(points, reach) }
    })
  const walls = buildings.map(({ rings }) => {
    const outline = rings[0] ?? []
    return {
      ...{ rings, closed: [...outline, ...outline.slice(0, 2)], near: rectangleOf(outline, wall) },
    }
  })
  return (x, y) =>
    streets.some(({ points, reach, near }) => near(x, y) && distanceToLine(x, y, points) < reach) ||
    walls.some(
      ({ rings, closed, near }) =>
        near(x, y) && (insideShape(x, y, rings) || distanceToLine(x, y, closed) < wall),
    ) ||
    trees.some((tree) => Math.hypot(tree.x - x, tree.y - y) < trunk)
}

/**
 * Fills the cemeteries of a tile with graves. Rows are counted from the middle of the city, so they go on across the
 * border of a tile, and the same place always has the same grave.
 */
export function layOutGraves(
  tile: Tile,
  around: readonly RoadPiece[],
  trees: readonly Tree[],
): Grave[] {
  const grounds = tile.areas.filter(({ kind }) => kind === 'cemetery')
  if (grounds.length === 0) return []
  const taken = obstacles(tile, around, trees)
  const [c, s] = [Math.cos(GRAVES_LIE), Math.sin(GRAVES_LIE)]
  const { along, across, full, slip, swing, bend, grave } = CEMETERY
  return grounds.flatMap(({ rings }) => {
    const graves: Grave[] = []
    const outline = rings[0] ?? []
    const corners = Array.from({ length: outline.length / 2 }, (_, i) => {
      const [x, y] = [outline[i * 2] ?? 0, outline[i * 2 + 1] ?? 0]
      return [x * c + y * s, y * c - x * s] as const
    })
    const range = (axis: 0 | 1, step: number): [first: number, last: number] => {
      const side = corners.map((corner) => corner[axis])
      return [
        Math.floor((Math.min(...side) - swing) / step),
        Math.ceil((Math.max(...side) + swing) / step),
      ]
    }
    const [[firstRow, lastRow], [first, last]] = [range(1, across), range(0, along)]
    for (let row = firstRow; row <= lastRow; row++)
      for (let place = first; place <= last; place++) {
        const random = seededRandom(seedFromPosition(place * along, row * across))
        if (random() > full) continue
        const p = place * along + (random() - 0.5) * 2 * slip
        const q =
          row * across + (random() - 0.5) * 2 * slip + Math.sin((p / bend) * Math.PI) * swing
        const [x, y] = [p * c - q * s, p * s + q * c]
        if (!insideShape(x, y, rings) || taken(x, y)) continue
        graves.push({
          ...{ x, y, turn: GRAVES_LIE + (random() - 0.5) * 0.07 },
          long: between(grave.long, random()),
          wide: between(grave.wide, random()),
          high: between(grave.high, random()),
          kind: random(),
        })
      }
    return graves
  })
}

/** Blocks of brick with a flat lid, many of them with a headstone. Without any writing. */
export function addGraves(boxes: BoxWriter, fine: BoxWriter, graves: readonly Grave[]): void {
  const { lid, stone, stones, colours, lids } = CEMETERY
  const pick = (list: readonly string[], chance: number) =>
    rgb(list[Math.floor(chance * list.length) % list.length] ?? '#ffffff')
  for (const { x, y, turn, long, wide, high, kind } of graves) {
    const paint = pick(colours, kind)
    const top = pick(lids, (kind * 13) % 1)
    const place = { x, y, turn }
    boxes.add({ ...place, bottom: 0, length: long, depth: wide, height: high, colour: paint })
    fine.add({
      ...{ ...place, bottom: high, colour: top, height: lid.high },
      ...{ length: long + lid.over * 2, depth: wide + lid.over * 2 },
    })
    if ((kind * 7) % 1 > stones) continue
    // Always at the same end, where the head lies.
    const away = -(long / 2 - stone.thick)
    fine.add({
      ...{ x: x + Math.cos(turn) * away, y: y + Math.sin(turn) * away, turn, colour: top },
      ...{ bottom: high + lid.high, length: stone.thick, depth: stone.wide },
      height: between(stone.high, (kind * 31) % 1),
    })
  }
}

/** Its four corners on the map. */
export function outlineOfGrave({ x, y, turn, long, wide }: Grave): number[] {
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  return (
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ] as const
  ).flatMap(([p, q]) => {
    const [a, b] = [(p * long) / 2, (q * wide) / 2]
    return [x + a * c - b * s, y + a * s + b * c]
  })
}
