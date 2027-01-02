import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { MeshWriter } from '../../src/engine/city/build/mesh-writer.ts'
import { RIVER } from '../../src/config/city.ts'
import { LANDMARKS } from '../../src/config/landmarks.ts'
import { LANDMARK_TEXTS } from '../../src/content/landmarks.ts'
import { buildLandmark, MODELS } from '../../src/engine/city/landmarks/build-landmark.ts'
import { Facade } from '../../src/engine/city/landmarks/kit/facade.ts'
import { rectangle } from '../../src/engine/city/landmarks/kit/outlines.ts'
import { Shaper } from '../../src/engine/city/landmarks/kit/shaper.ts'
import { smooth } from '../../src/engine/city/landmarks/kit/stuff.ts'
import { withoutSpareCorners } from '../../src/engine/city/landmarks/model.ts'
import { egg, limb, robe, sheet } from '../../src/engine/city/landmarks/sculpt/shapes.ts'
import { skinOf } from '../../src/engine/city/landmarks/sculpt/skin.ts'
import { WALL_STRIDE } from '../../src/engine/ride/ride-data.ts'
import { nearestLandmark } from '../../src/engine/world/nearest-landmark.ts'
import type { LandmarkSite } from '../../src/shared/landmarks.ts'
import type { Skin } from '../../src/shared/statue.ts'
import { wrongTriangles } from './triangles.ts'

const corner = (list: ArrayLike<number>, i: number): number[] =>
  [0, 1, 2].map((axis) => list[i * 3 + axis] ?? 0)

/** Triangles whose front looks into the figure. They would be invisible. */
function insideOut({ position, normal, index }: Skin): number {
  let wrong = 0
  for (let i = 0; i < index.length; i += 3) {
    const [a = [], b = [], c = []] = [0, 1, 2].map((k) => corner(position, index[i + k] ?? 0))
    const u = b.map((v, axis) => v - (a[axis] ?? 0))
    const v = c.map((w, axis) => w - (a[axis] ?? 0))
    const front = [0, 1, 2].map(
      (axis) =>
        (u[(axis + 1) % 3] ?? 0) * (v[(axis + 2) % 3] ?? 0) -
        (u[(axis + 2) % 3] ?? 0) * (v[(axis + 1) % 3] ?? 0),
    )
    const out = corner(normal, index[i] ?? 0)
    if (front.reduce((sum, n, axis) => sum + n * (out[axis] ?? 0), 0) < -1e-9) wrong++
  }
  return wrong
}

describe('sculpture from soft shapes', () => {
  it('puts the surface where the shape ends', () => {
    const ball = skinOf([egg([2, 5, 0], [1, 1, 1])], { cell: 0.1, melt: 0 })
    expect(insideOut(ball)).toBe(0)
    for (let i = 0; i < ball.position.length; i += 3) {
      const [x = 0, y = 0, z = 0] = corner(ball.position, i / 3)
      expect(Math.hypot(x - 2, y - 5, z)).toBeCloseTo(1, 1)
    }
  })

  it('has no holes: every edge belongs to exactly two triangles', () => {
    const { index } = skinOf(
      [
        egg([0, 1.7, 0], [0.2, 0.25, 0.2]),
        limb([0, 1.5, 0], [0, 0.8, 0], 0.3, 0.2),
        robe([0, 0.8, 0], [0, 0, 0], 0.3, 0.5, { count: 7, deep: 0.05 }),
      ],
      { cell: 0.05, melt: 0.08 },
    )
    const edges = new Map<string, number>()
    for (let i = 0; i < index.length; i += 3)
      for (const [a, b] of [
        [0, 1],
        [1, 2],
        [2, 0],
      ] as const) {
        const ends = [index[i + a] ?? 0, index[i + b] ?? 0].sort((p, q) => p - q).join(' ')
        edges.set(ends, (edges.get(ends) ?? 0) + 1)
      }
    expect([...edges.values()].filter((count) => count % 2 === 1)).toHaveLength(0)
  })

  it('stretches cloth between three points, equally thick everywhere', () => {
    const cloth = sheet([0, 0, 0], [2, 0, 0], [0, 2, 0], 0.1)
    expect(cloth.distance(0.5, 0.5, 0)).toBeCloseTo(-0.1)
    expect(cloth.distance(0.5, 0.5, 0.4)).toBeCloseTo(0.3)
    expect(cloth.distance(-1, 0.5, 0)).toBeCloseTo(0.9)
    expect(cloth.distance(2, 2, 0)).toBeCloseTo(Math.SQRT2 - 0.1)
    expect(insideOut(skinOf([cloth], { cell: 0.05, melt: 0 }))).toBe(0)
  })

  it('melts two shapes into one', () => {
    const apart = [egg([-0.55, 0, 0], [0.5, 0.5, 0.5]), egg([0.55, 0, 0], [0.5, 0.5, 0.5])]
    const middle = (melt: number): boolean =>
      Array.from(skinOf(apart, { cell: 0.05, melt }).position).some(
        (v, i) => i % 3 === 0 && Math.abs(v) < 0.03,
      )
    expect(middle(0)).toBe(false)
    expect(middle(0.5)).toBe(true)
  })
})

describe('openings in a wall', () => {
  const plain = smooth('#000000')
  const window = rectangle(4, 1, 6, 3)
  /** All corners as right, up and front, with the direction that their surface looks at. */
  const build = (draw: (wall: Facade) => void) => {
    const mesh = new MeshWriter(0, 0)
    draw(new Facade(new Shaper(mesh, 0, 0, 0), [0, 0], [10, 0]))
    const { position, normal } = mesh.finish()
    return Array.from({ length: position.length / 3 }, (_, i) => ({
      place: [...position.slice(i * 3, i * 3 + 3)],
      looks: [...normal.slice(i * 4, i * 4 + 3)].map((n) => Math.round(n / 127) + 0),
    }))
  }
  const looksAt = (corners: ReturnType<typeof build>, up: number): number[] =>
    corners.find(({ place, looks }) => place[1] === up && looks[1] !== 0)?.looks ?? []

  it('shows the inner sides of a window: the sill from above and the lintel from below', () => {
    const corners = build((wall) =>
      wall.wall(
        rectangle(0, 0, 10, 4),
        [{ shape: window, deep: 1, side: plain, back: plain }],
        plain,
      ),
    )
    expect(looksAt(corners, 1)).toEqual([0, 1, 0])
    expect(looksAt(corners, 3)).toEqual([0, -1, 0])
  })

  it('shows the outer sides of a raised frame: its foot from below and its top from above', () => {
    const corners = build((wall) => wall.raised([window], 0, 0.2, plain))
    expect(looksAt(corners, 1)).toEqual([0, -1, 0])
    expect(looksAt(corners, 3)).toEqual([0, 1, 0])
  })
})

it('joins the pieces of a straight wall', () => {
  expect(withoutSpareCorners([0, 0, 5, 0.05, 10, 0, 10, 8, 0, 8])).toEqual([
    0, 0, 10, 0, 10, 8, 0, 8,
  ])
})

/** The real places of the last build. Without one, `npm run data` has not run yet and there is nothing to check. */
const sites = ((): LandmarkSite[] => {
  const world = 'public/world/'
  if (!existsSync(`${world}manifest.json`)) return []
  const { build } = JSON.parse(readFileSync(`${world}manifest.json`, 'utf8')) as { build: string }
  return JSON.parse(readFileSync(`${world}${build}/landmarks.json`, 'utf8')) as LandmarkSite[]
})()

describe.skipIf(sites.length === 0)('models of famous places', () => {
  it.each(sites.map((site) => [site.id, site] as const))(
    'shows %s from the right side, with walls to stop at',
    (_, site) => {
      const { main, near, far, ride, footprints } = buildLandmark(site, true)
      expect(wrongTriangles(main)).toBe(0)
      // Where two limbs of a sculpture meet in a sharp crease, a few tiny triangles may fold over.
      for (const mesh of [near, far])
        if (mesh) expect(wrongTriangles(mesh) / (mesh.index.length / 3)).toBeLessThan(0.005)
      expect(main.position.every(Number.isFinite)).toBe(true)
      expect(ride.walls.items.length).toBeGreaterThan(0)
      expect(Math.max(...footprints.heights)).toBeGreaterThan(1)
    },
  )
})

describe('مرسى المتنبي', () => {
  // A platform of 60 × 6 m whose long side looks at the river in the south-west.
  const [cos, sin] = [0.779, -0.626]
  const at = (along: number, out: number): number[] => [
    along * cos + out * sin,
    along * sin - out * cos,
  ]
  const ring = [...at(0, 0), ...at(0, 6), ...at(60, 6), ...at(60, 0)]
  const landing: LandmarkSite = {
    ...{ id: 'mutanabbi-landing', x: 20, y: -20, up: 0, clear: 0, rounds: [], shapes: [[ring]] },
  }
  const { main, ride, x, y } = buildLandmark(landing, true)
  const places = Array.from({ length: main.position.length / 3 }, (_, i) => {
    const [east = 0, up = 0, south = 0] = corner(main.position, i)
    const [dx, dy] = [east + x, -south + y]
    return { out: dx * sin - dy * cos, up }
  })

  it('floats on the river and never rises above the street like a bridge', () => {
    const river = places.filter(({ out }) => out > 6)
    expect(river.length).toBeGreaterThan(1000)
    expect(Math.min(...river.map(({ up }) => up))).toBeLessThan(RIVER.level)
    expect(Math.max(...river.map(({ up }) => up))).toBeLessThan(0.1)
  })

  it('keeps the motorcycle on the bank, with a gate in front of every gangway', () => {
    // Three gates and the board of the river taxi, with four sides each.
    expect(ride.walls.items.length / WALL_STRIDE).toBe(16)
    expect(wrongTriangles(main)).toBe(0)
  })
})

describe('the place you stand in front of', () => {
  const site = (id: string, x: number, y: number, ring: number[] = []): LandmarkSite => ({
    ...{ id, x, y, up: 0, clear: 0, rounds: [], shapes: ring.length ? [[ring]] : [] },
  })
  const wall = site('long wall', 50, 0, [0, -1, 100, -1, 100, 1, 0, 1])
  const statue = site('statue', 50, 80)

  it('counts from the edge of a long wall, not from its middle', () => {
    expect(nearestLandmark([wall, statue], -30, 0, 40)).toBe('long wall')
    expect(nearestLandmark([wall, statue], -50, 0, 40)).toBeNull()
  })

  it('chooses the closest one', () => {
    expect(nearestLandmark([wall, statue], 50, 30, 60)).toBe('long wall')
    expect(nearestLandmark([wall, statue], 50, 60, 60)).toBe('statue')
  })

  it('prefers a statue that you stand in front of to the long wall beside you', () => {
    const poet = { ...site('poet', 50, 12), clear: 4 }
    expect(nearestLandmark([wall, poet], 50, 3, 60)).toBe('poet')
    expect(nearestLandmark([wall, poet], 10, 3, 60)).toBe('long wall')
    // It does not greet you from further away than other places.
    expect(nearestLandmark([poet], 50, 75, 60)).toBeNull()
  })

  it('appears from further away when no street comes close to it', () => {
    const garden = { ...site('garden', 200, 0), greet: 90 }
    expect(nearestLandmark([garden], 200, 80, 60)).toBe('garden')
    expect(nearestLandmark([garden], 200, 95, 60)).toBeNull()
    // Still, whatever is closer wins.
    expect(nearestLandmark([garden, site('statue', 200, 120)], 200, 80, 60)).toBe('statue')
  })

  it.skipIf(sites.length === 0)('greets riders on the streets around ساحة التحرير', () => {
    expect(nearestLandmark(sites, 29, -23, LANDMARKS.greet)).toBe('freedom')
  })
})

describe('what the game says about them', () => {
  const { landmarks } = JSON.parse(readFileSync('data/reference/landmarks.json', 'utf8')) as {
    landmarks: { id: string }[]
  }
  const ids = landmarks.map(({ id }) => id).sort()

  it('has a model and a text for every place, and nothing more', () => {
    expect(Object.keys(MODELS).sort()).toEqual(ids)
    expect(Object.keys(LANDMARK_TEXTS).sort()).toEqual(ids)
  })

  it('names the creator of every work of art', () => {
    const works = ['freedom', 'kahramana', 'mutanabbi', 'rusafi', 'shaheed']
    for (const id of [...works, 'saving-culture', 'shahrazad', 'sadoun'])
      expect(LANDMARK_TEXTS[id]?.by?.ar).toMatch(/النحات/)
    // The one at دار الكتب والوثائق is by محمد غني حكمت. This one is not.
    expect(LANDMARK_TEXTS['mutanabbi']?.by?.ar).toContain('سعد الربيعي')
  })

  it('gives both names of a disputed grave, and does not decide whose it is', () => {
    const { name, about } = LANDMARK_TEXTS['asifiya'] ?? {}
    expect(name?.ar).toContain('الكليني')
    expect(about?.ar).toMatch(/الآصفية.*المنسوب إلى/)
    expect(about?.en).toMatch(/Al-Asifiya.*attributed to/)
  })
})
