import { readdirSync, readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { describe, expect, it } from 'vitest'
import type { Person } from '../../data-pipeline/statues/body.ts'
import { Clay } from '../../data-pipeline/statues/clay.ts'
import { ball, drape, gown } from '../../data-pipeline/statues/cloth.ts'
import { Pose } from '../../data-pipeline/statues/pose.ts'
import { reliefOf } from '../../data-pipeline/statues/relief.ts'
import { hull, limb, sheet } from '../../data-pipeline/statues/solids.ts'
import type { Vec } from '../../data-pipeline/statues/vector.ts'
import { Wall } from '../../data-pipeline/statues/wall.ts'
import { statueFiles } from '../../src/engine/city/landmarks/statues.ts'
import { decodeStatue, encodeStatue, type Skin } from '../../src/shared/statue.ts'

const FOLDER = new URL('../../src/assets/statues/', import.meta.url)
const files = readdirSync(FOLDER)

const corner = (list: ArrayLike<number>, i: number): number[] =>
  [0, 1, 2].map((axis) => list[i * 3 + axis] ?? 0)

/** Triangles whose front looks into the figure, compared with the light on their first corner. */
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

describe('a statue as a file', () => {
  const skin = {
    position: [0, 0, 0, 2, 0, 0, 0, 3, 0, 2, 3, 1.5],
    normal: [0, 0, 1, 0, 1, 0, -1, 0, 0, 0, 0, -1],
    index: [3, 1, 0, 0, 2, 3],
    hollow: [0, 0.2, 0.6, 1],
  }

  it('comes back as it went in', () => {
    const back = decodeStatue(encodeStatue(skin))
    expect(back.index).toHaveLength(6)
    // The corners change their order, so every corner of every triangle is compared.
    skin.index.forEach((corner, i) => {
      const now = back.index[i] ?? 0
      for (const axis of [0, 1, 2]) {
        expect(back.position[now * 3 + axis]).toBeCloseTo(skin.position[corner * 3 + axis] ?? 0, 3)
        expect(back.normal[now * 3 + axis]).toBeCloseTo(skin.normal[corner * 3 + axis] ?? 0, 2)
      }
      expect(back.hollow?.[now]).toBeCloseTo(skin.hollow[corner] ?? 0, 2)
    })
  })

  it('refuses a file that was cut off', () => {
    expect(() => decodeStatue(encodeStatue(skin).slice(0, -1))).toThrow('wrong length')
  })
})

describe('shapes of welded metal', () => {
  const corners = [0, 1].flatMap((x) => [0, 1].flatMap((y) => [0, 1].map((z): Vec => [x, y, z])))

  it('wraps a skin around corners, without the ones inside', () => {
    const box = hull([...corners, [0.5, 0.5, 0.5]])
    expect(box.away([0.5, 0.5, 0.5])).toBeCloseTo(-0.5)
    expect(box.away([1.25, 0.5, 0.5])).toBeCloseTo(0.25)
    expect([box.low, box.high]).toEqual([
      [0, 0, 0],
      [1, 1, 1],
    ])
  })

  it('makes sheets as thick as asked, and limbs that get thinner', () => {
    const plate = sheet(
      [
        [0, 0, 0],
        [2, 0, 0],
        [0, 2, 0],
      ],
      0.1,
    )
    expect(plate.away([0.4, 0.4, 0])).toBeCloseTo(-0.05)
    const arm = limb([0, 0, 0], 0.2, [1, 0, 0], 0.1)
    expect(arm.away([0, 0.3, 0])).toBeCloseTo(0.1)
    expect(arm.away([1, 0.3, 0])).toBeCloseTo(0.2)
  })
})

describe('the statues of the game', () => {
  it.each(files)('%s is complete and light enough for a phone', (file) => {
    const packed = readFileSync(new URL(file, FOLDER))
    expect(packed.length).toBeLessThan(file.endsWith('-far.bin') ? 30_000 : 450_000)
    const { position, normal, index } = decodeStatue(gunzipSync(packed))
    const values = Array.from(position)
    expect(values.every(Number.isFinite)).toBe(true)
    expect(Array.from(index).every((corner) => corner < position.length / 3)).toBe(true)
    const lengths = Array.from({ length: normal.length / 3 }, (_, i) =>
      Math.hypot(normal[i * 3] ?? 0, normal[i * 3 + 1] ?? 0, normal[i * 3 + 2] ?? 0),
    )
    expect(lengths.filter((length) => length < 0.9)).toHaveLength(0)
    // Thin edges of a simplified statue may bend over. A statue that is inside out would have nearly all of them.
    expect(insideOut({ position, normal, index }) / (index.length / 3)).toBeLessThan(0.1)
  })

  it('have a simple version for people far away, and only that one is loaded from there', () => {
    const places = [
      'eagles',
      'freedom',
      'kahramana',
      'mutanabbi',
      'rusafi',
      'sadoun',
      'saving-culture',
    ]
    for (const place of [...places, 'shahrazad']) {
      const [near, far] = [statueFiles(place, true), statueFiles(place, false)]
      expect(near).toHaveLength(far.length * 2)
      expect(far.every(([name]) => name.endsWith('-far'))).toBe(true)
    }
    expect(statueFiles('shaheed', true)).toHaveLength(0)
  })
})

describe('the workshop', () => {
  it('closes a hand to a fist: the tip of a finger comes back to the palm', () => {
    const bone = (name: string, parent: string | null, head: Vec, tail: Vec) => ({
      ...{ name, parent, head, tail },
    })
    const row = (number: number, x: number) => [
      bone(`finger${number}-1.R`, 'wrist.R', [x, -0.1, 0], [x, -0.14, 0]),
      bone(`finger${number}-2.R`, `finger${number}-1.R`, [x, -0.14, 0], [x, -0.17, 0]),
      bone(`finger${number}-3.R`, `finger${number}-2.R`, [x, -0.17, 0], [x, -0.19, 0]),
    ]
    const bones = [
      bone('wrist.R', null, [0, 0, 0], [0, -0.1, 0]),
      ...[...row(2, 0.03), ...row(3, 0.01), ...row(5, -0.03)],
    ]
    const hand: Person = {
      ...{ corners: new Float64Array(), quads: new Uint32Array(), bones, weights: {} },
    }
    const tip = new Pose(hand).finger('R', 3, [100, 60, 0]).end('finger3-3.R')
    const straight = new Pose(hand).end('finger3-3.R')
    // Past 90 degrees it used to bend the other way, and then the tip pointed away from the hand.
    expect(tip[1]).toBeGreaterThan(-0.06)
    expect(straight[1]).toBeCloseTo(-0.19)
  })

  it('hangs a gown between its rings, and no lower', () => {
    const cloth = gown(
      [
        [1, 0, 0, 0.2, 0.15],
        [0, 0, 0, 0.4, 0.3],
      ],
      { count: 8, deep: [0, 0] },
    )
    expect(cloth(0.3, 0.1, 0)).toBeLessThan(0)
    expect(cloth(0.3, 0.95, 0)).toBeGreaterThan(0)
    expect(cloth(0, 1.1, 0)).toBeGreaterThan(0)
    expect(cloth(0, -0.1, 0)).toBeGreaterThan(0)
  })

  it('reads the verse of المتنبي from the right: its first letter is a tall alif', () => {
    const ink = reliefOf(0)
    const column = (from: number, to: number): number =>
      Array.from({ length: 400 }, (_, i) =>
        ink(from + ((to - from) * (i % 20)) / 20, 0.15 + (0.5 * Math.floor(i / 20)) / 20),
      ).reduce((sum, v) => sum + v, 0)
    expect(column(0.97, 1)).toBeGreaterThan(100)
    expect(ink(-0.1, 0.5)).toBe(0)
  })

  it('cuts metal for a relief from a drawn outline, with a hole down to the stone', () => {
    const wall = new Wall(0.02, [0, 0], [2, 2])
    const square = [
      [0.4, 0.4],
      [1.6, 0.4],
      [1.6, 1.6],
      [0.4, 1.6],
    ] as const
    wall.plate(square, { out: 0.3, round: 0.05, sharp: true })
    expect(wall.clay.at(1, 1, 0.3)).toBeCloseTo(0, 2)
    expect(wall.clay.at(1, 1, 0.2)).toBeLessThan(0)
    expect(wall.clay.at(1.75, 1, 0.1)).toBeGreaterThan(0)
    wall.hole([1, 1], [0.2, 0.3])
    expect(wall.clay.at(1, 1, 0.1)).toBeGreaterThan(0)
    expect(wall.clay.at(1.3, 1, 0.1)).toBeLessThan(0)
  })

  it('puts a finished piece on the wall, larger, flatter and mirrored', () => {
    const piece = new Clay([-0.2, -0.2, -0.2], [0.4, 0.2, 0.2], 0.01)
    const shape = ball([0.15, 0, 0], [0.1, 0.1, 0.1])
    piece.work((_, x, y, z) => shape(x, y, z))
    const wall = new Wall(0.02, [0, 0], [3, 3])
    const put = { at: [1.5, 1.5, 0.3], size: 2, melt: 0 } as const
    wall.put({ clay: piece, origin: [0, 0, 0] }, { ...put, mirrored: true })
    expect(wall.clay.at(1.2, 1.5, 0.3)).toBeLessThan(0)
    expect(wall.clay.at(1.8, 1.5, 0.3)).toBeGreaterThan(0)
    // Twice as large, but less deep than that.
    expect(wall.clay.at(1.2, 1.68, 0.3)).toBeLessThan(0)
    expect(wall.clay.at(1.2, 1.5, 0.48)).toBeGreaterThan(0)
  })

  it('lets cloth fall straight down from the widest place', () => {
    const clay = new Clay([-1, -1, -1], [1, 1, 1], 0.1)
    const round = ball([0, 0.4, 0], [0.5, 0.5, 0.5])
    clay.work((_, x, y, z) => round(x, y, z))
    expect(clay.at(0.4, -0.5, 0)).toBeGreaterThan(0)
    drape(clay, 0.4, 0.05)
    expect(clay.at(0.4, -0.5, 0)).toBeLessThan(0)
    expect(clay.at(0.6, -0.5, 0)).toBeGreaterThan(0)
  })
})
