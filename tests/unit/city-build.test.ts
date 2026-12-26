import { describe, expect, it } from 'vitest'
import { LAYERS, RIVER } from '../../src/config/city.ts'
import { NUMBERS_PER_BOX, packColour } from '../../src/engine/city/build/box-writer.ts'
import { SURFACES, type MeshData } from '../../src/engine/city/build/mesh-writer.ts'
import { triangulate } from '../../src/engine/city/build/polygon.ts'
import { bridgeRailings, underpassRailings } from '../../src/engine/city/build/railings.ts'
import { ribbon } from '../../src/engine/city/build/ribbon.ts'
import { buildOverview, buildTile } from '../../src/engine/city/build/tile-build.ts'
import { inset } from '../../src/shared/outline.ts'
import type { Building, RoadPiece, Tile } from '../../src/shared/tile.ts'

const square = (x: number, y: number, size: number): number[] => [
  ...[x, y, x + size, y],
  ...[x + size, y + size, x, y + size],
]
const house = (x: number, y: number, more: Partial<Building> = {}): Building => ({
  kind: 'generic',
  source: 'plot',
  height: 7.7,
  heightEstimated: true,
  name: null,
  rings: [square(x, y, 12)],
  ...more,
})
const road = (points: number[], more: Partial<RoadPiece> = {}): RoadPiece => ({
  kind: 'primary',
  oneway: false,
  bridge: false,
  tunnel: false,
  link: false,
  restricted: false,
  level: 0,
  width: 10,
  name: null,
  points,
  heights: null,
  ...more,
})
const tile = (more: Partial<Tile>): Tile => ({
  tx: 0,
  ty: 0,
  roads: [],
  areas: [],
  buildings: [],
  pavements: [],
  beyond: [],
  ...more,
})

const surfaces = (mesh: MeshData | null): Set<string> =>
  new Set(
    Array.from({ length: (mesh?.colour.length ?? 0) / 4 }, (_, i) => {
      return SURFACES[mesh?.colour[i * 4 + 3] ?? 0] ?? '?'
    }),
  )

/** Every triangle must look the same way as its corners say. Otherwise it would be invisible. */
function wrongTriangles({ position, normal, index }: MeshData): number {
  let wrong = 0
  const at = (list: Float32Array | Int8Array, i: number, size: number): number[] =>
    [0, 1, 2].map((axis) => list[i * size + axis] ?? 0)
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((corner) => index[i + corner] ?? 0) as [number, number, number]
    const [p, q, r] = [a, b, c].map((n) => at(position, n, 3)) as [number[], number[], number[]]
    const [u, v] = [q, r].map((point) => point.map((n, axis) => n - (p[axis] ?? 0))) as [
      number[],
      number[],
    ]
    const cross = [
      (u[1] ?? 0) * (v[2] ?? 0) - (u[2] ?? 0) * (v[1] ?? 0),
      (u[2] ?? 0) * (v[0] ?? 0) - (u[0] ?? 0) * (v[2] ?? 0),
      (u[0] ?? 0) * (v[1] ?? 0) - (u[1] ?? 0) * (v[0] ?? 0),
    ]
    const facing = at(normal, a, 4).reduce((sum, n, axis) => sum + n * (cross[axis] ?? 0), 0)
    if (facing < -1e-3) wrong++
  }
  return wrong
}

const heights = (mesh: MeshData | null | undefined): number[] =>
  [...(mesh?.position ?? [])].filter((_, i) => i % 3 === 1)

describe('buildings in 3D', () => {
  it('shows every wall and roof from the right side', () => {
    const { buildings } = buildTile(tile({ buildings: [house(20, 20), house(60, 20)] }))
    if (!buildings) throw new Error('nothing was built')
    expect(wrongTriangles(buildings)).toBe(0)
    expect(Math.max(...heights(buildings))).toBeCloseTo(7.7)
  })

  it('keeps walls between neighbours blank and opens shops to a main street', () => {
    const alone = buildTile(tile({ buildings: [house(100, 100)] }))
    expect(surfaces(alone.buildings)).toContain('house')
    const street = road([0, 88, 256, 88])
    const shop = buildTile(tile({ buildings: [house(100, 100)], roads: [street] }))
    expect(surfaces(shop.buildings)).toContain('shop')
    const row = [house(76, 100), house(88, 100), house(100, 100), house(88, 88), house(88, 112)]
    const middle = buildTile(tile({ buildings: row }))
    const blank = buildTile(tile({ buildings: row.slice(0, 1) }))
    const count = (mesh: MeshData | null): number =>
      [...(mesh?.colour ?? [])].filter((c, i) => i % 4 === 3 && SURFACES[c] === 'plain').length
    expect(count(blank.buildings)).toBe(0)
    expect(count(middle.buildings)).toBeGreaterThan(12)
  })

  it.each(['worship', 'monument', 'restricted'] as const)('keeps a %s building plain', (kind) => {
    const quiet = house(100, 100, { kind, height: 12 })
    const built = buildTile(tile({ buildings: [quiet], roads: [road([0, 88, 256, 88])] }))
    expect([...surfaces(built.buildings)].sort()).toEqual(['plain', 'roof'])
    expect(built.boxes.length).toBe(0)
  })

  it('places whole boxes with whole colours', () => {
    const { boxes } = buildTile(tile({ buildings: [house(100, 100, { height: 14.5 })] }))
    expect(boxes.length % NUMBERS_PER_BOX).toBe(0)
    expect(boxes.length).toBeGreaterThan(0)
    for (let i = 7; i < boxes.length; i += NUMBERS_PER_BOX)
      expect(Number.isInteger(boxes[i])).toBe(true)
    expect(packColour([200.6, 100.4, 50.2])).toBe(201 * 65536 + 100 * 256 + 50)
  })

  it('remembers roofs for the camera', () => {
    const { footprints } = buildTile(tile({ buildings: [house(20, 20), house(60, 20)] }))
    expect([...footprints.starts]).toEqual([0, 8, 16])
    expect(footprints.heights).toHaveLength(2)
  })
})

describe('roads and water in 3D', () => {
  it('keeps the width of a road in a bend', () => {
    const [, bend] = ribbon([0, 0, 100, 0, 100, 100], null)
    expect(Math.hypot(bend?.leftX ?? 0, bend?.leftY ?? 0)).toBeCloseTo(Math.SQRT2)
  })

  it('raises pavements above the road, with a kerb around them', () => {
    const pavements = [[square(20, 60, 10)], [[0, 70, 30, 70, 30, 72, 0, 72]]]
    const roads = [road([0, 50, 120, 60, 256, 50])]
    const { ground } = buildTile(tile({ roads, pavements }))
    if (!ground) throw new Error('nothing was built')
    expect(wrongTriangles(ground)).toBe(0)
    expect(surfaces(ground)).toEqual(new Set(['pavement', 'kerb', 'asphalt']))
    expect(Math.max(...heights(ground))).toBeLessThan(LAYERS.opening)
    // The second one touches the tile border, where it goes on in the next tile and has no kerb.
    const kerbs = [...ground.colour].filter((c, i) => i % 4 === 3 && SURFACES[c] === 'kerb')
    expect(kerbs.length / 4).toBe(2 * (4 + 3))
  })

  it('leaves out the edge line of a road where another one crosses', () => {
    const roads = [road([0, 50, 200, 50]), road([100, 0, 100, 120])]
    const { ground } = buildTile(tile({ roads }))
    const corners = Array.from({ length: (ground?.detail.length ?? 0) / 4 }, (_, i) => ({
      x: ground?.position[i * 3] ?? 0,
      width: ground?.detail[i * 4 + 2] ?? 0,
      side: Math.abs(ground?.detail[i * 4] ?? 0),
      covered: ground?.detail[i * 4 + 3] ?? 0,
    })).filter((c) => c.width > 0 && c.side === 5)
    expect(corners.filter((c) => c.covered === 1).length).toBeGreaterThan(4)
    expect(corners.filter((c) => Math.abs(c.x - 100) > 6 && c.covered === 1)).toEqual([])
  })

  it('opens a railing where another road joins the bridge', () => {
    const bridge = road([10, 50, 130, 50, 250, 50], { level: 1, bridge: true, heights: [6, 6, 6] })
    const slip = road([130, 50, 130, 120], { level: 1, bridge: true, heights: [6, 6], width: 8 })
    const below = road([60, 0, 60, 120])
    expect(bridgeRailings(bridge, [bridge, below])).toHaveLength(2)
    const parts = bridgeRailings(bridge, [bridge, slip])
    expect(parts.filter((p) => p.side > 0)).toHaveLength(2)
    expect(parts.filter((p) => p.side < 0)).toHaveLength(1)
  })

  it('opens the ground above a sunken road and closes it above a tunnel', () => {
    const heightsDown = [0, -3, -5.5]
    const open = road([20, 50, 60, 50, 100, 50], { heights: heightsDown })
    const covered = road([100, 50, 140, 50], { level: -1, tunnel: true, heights: [-5.5, -5.5] })
    const { sunken } = buildTile(tile({ roads: [open, covered] }))
    if (!sunken) throw new Error('nothing was built')
    expect(Math.min(...heights(sunken.floor))).toBeCloseTo(-5.5, 0)
    const lid = [...sunken.openings.position].filter((_, i) => i % 3 === 0)
    expect(Math.max(...lid)).toBeCloseTo(100)
    expect(wrongTriangles(sunken.floor) + wrongTriangles(sunken.walls)).toBe(0)
  })

  it('puts railings around an underpass, but not between its two lanes', () => {
    const down = { heights: [-5, -5], width: 10 }
    const [north, south] = [road([20, 61, 90, 61], down), road([20, 50, 90, 50], down)]
    expect(underpassRailings(south, [south])).toHaveLength(2)
    const sides = underpassRailings(south, [north, south]).map((r) => Math.sign(r.side))
    expect(sides).toEqual([-1])
  })

  it('carries a bridge on piers and never leaves it floating', () => {
    const bridge = road([10, 50, 130, 50, 250, 50], { level: 1, bridge: true, heights: [6, 6, 6] })
    const { piers, buildings } = buildTile(tile({ roads: [bridge] }))
    expect(piers.length / NUMBERS_PER_BOX).toBe(8)
    expect(Math.max(...heights(buildings))).toBeCloseTo(6.95)
  })

  it('paints the far ground from the lowest layer to the highest', () => {
    const { ground } = buildOverview(
      tile({
        areas: [
          { kind: 'plaza', name: null, rings: [square(40, 40, 20)] },
          { kind: 'park', name: null, rings: [square(0, 0, 200)] },
        ],
        roads: [
          road([100, 0, 100, 200], { level: 1, bridge: true, heights: [6, 6] }),
          road([0, 100, 200, 100], { kind: 'motorway' }),
        ],
      }),
    )
    const drawn = [...ground.index].map((corner) => ({
      surface: SURFACES[ground.colour[corner * 4 + 3] ?? 0],
      height: ground.position[corner * 3 + 1] ?? 0,
    }))
    expect([...new Set(drawn.map((d) => d.surface))]).toEqual(['grass', 'plaza', 'asphalt'])
    expect(drawn.at(-1)?.height).toBeGreaterThan(5)
  })

  it('puts the river below the city, with banks that you can see', () => {
    const river = { kind: 'water' as const, name: null, rings: [square(-500, -500, 1000)] }
    const { water } = buildOverview(tile({ areas: [river] }))
    expect(Math.max(...heights(water.surface))).toBeCloseTo(RIVER.level)
    expect(wrongTriangles(water.banks)).toBe(0)
  })
})

describe('shapes', () => {
  it('triangulates a shape with a hole and keeps the hole empty', () => {
    const { points, index } = triangulate([square(0, 0, 10), square(4, 4, 2).reverse()])
    let area = 0
    for (let i = 0; i < index.length; i += 3) {
      const [a = 0, b = 0, c = 0] = index.slice(i, i + 3)
      const at = (n: number): [number, number] => [points[n * 2] ?? 0, points[n * 2 + 1] ?? 0]
      const [[ax, ay], [bx, by], [cx, cy]] = [at(a), at(b), at(c)]
      area += ((bx - ax) * (cy - ay) - (cx - ax) * (by - ay)) / 2
    }
    expect(area).toBeCloseTo(96)
  })

  it('moves an outline inwards', () => {
    expect(inset(square(0, 0, 10), 1).map(Math.round)).toEqual(square(1, 1, 8))
  })
})
