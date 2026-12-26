/** Tree models made of a few triangles. All sizes are for a crown with a radius of one metre. */
import { seededRandom } from '@/shared/random.ts'

export interface TreeShape {
  readonly position: Float32Array<ArrayBuffer>
  readonly normal: Float32Array<ArrayBuffer>
  readonly uv: Float32Array<ArrayBuffer>
  /** 0 for the trunk, 1 for leaves. */
  readonly leafy: Float32Array<ArrayBuffer>
  /** How much light reaches this corner through the other leaves, from 0 to 1. */
  readonly shade: Float32Array<ArrayBuffer>
  readonly index: Uint32Array<ArrayBuffer>
}

type Vector = readonly [number, number, number]

class ShapeWriter {
  private readonly position: number[] = []
  private readonly normal: number[] = []
  private readonly uv: number[] = []
  private readonly leafy: number[] = []
  private readonly shade: number[] = []
  private readonly index: number[] = []

  corner(
    position: Vector,
    normal: Vector,
    [u, v]: readonly [number, number],
    leafy: 0 | 1,
    shade: number,
  ): number {
    const length = Math.hypot(...normal) || 1
    this.position.push(...position)
    this.normal.push(...normal.map((n) => n / length))
    this.uv.push(u, v)
    this.leafy.push(leafy)
    this.shade.push(shade)
    return this.leafy.length - 1
  }

  quad(a: number, b: number, c: number, d: number): void {
    this.index.push(a, b, c, a, c, d)
  }

  /** A tube through a few points, slowly getting thinner. */
  trunk(path: readonly Vector[], from: number, to: number, sides: number): void {
    let last: number[] = []
    path.forEach(([x, y, z], i) => {
      const radius = from + ((to - from) * i) / (path.length - 1)
      const ring = Array.from({ length: sides + 1 }, (_, side) => {
        const angle = (side / sides) * Math.PI * 2
        const [c, s] = [Math.cos(angle), Math.sin(angle)]
        return this.corner([x + c * radius, y, z + s * radius], [c, 0.1, s], [0, 0], 0, 0.75)
      })
      for (let side = 0; side < sides && last.length > 0; side++)
        this.quad(
          last[side + 1] as number,
          last[side] as number,
          ring[side] as number,
          ring[side + 1] as number,
        )
      last = ring
    })
  }

  finish(): TreeShape {
    return {
      position: new Float32Array(this.position),
      normal: new Float32Array(this.normal),
      uv: new Float32Array(this.uv),
      leafy: new Float32Array(this.leafy),
      shade: new Float32Array(this.shade),
      index: new Uint32Array(this.index),
    }
  }
}

/** A round crown of leaf bunches that point in all directions. */
export function leafTree(bunches: number, size: number): TreeShape {
  const shape = new ShapeWriter()
  const random = seededRandom(bunches)
  const middle = 1.75
  shape.trunk(
    [
      [0, -0.1, 0],
      [0.05, 0.7, 0.03],
      [0, 1.5, 0],
    ],
    0.11,
    0.06,
    bunches > 20 ? 6 : 3,
  )
  for (let i = 0; i < bunches; i++) {
    // Even steps around a ball (the golden angle), a little shaken.
    const up = 1 - (2 * (i + 0.5)) / bunches
    const around = i * 2.39996 + random() * 0.5
    const flat = Math.sqrt(1 - up * up)
    const away = 0.4 + random() * 0.5
    const out: Vector = [Math.cos(around) * flat, up, Math.sin(around) * flat]
    const centre: Vector = [out[0] * away, middle + out[1] * away * 0.78, out[2] * away]
    const [turn, tilt] = [random() * Math.PI * 2, (random() - 0.5) * 1.6]
    const half = size * (0.8 + random() * 0.4)
    const a: Vector = [Math.cos(turn) * half, 0, Math.sin(turn) * half]
    const b: Vector = [
      -Math.sin(turn) * Math.sin(tilt) * half,
      Math.cos(tilt) * half,
      Math.cos(turn) * Math.sin(tilt) * half,
    ]
    const corner = (p: number, q: number): number => {
      const position: Vector = [
        centre[0] + a[0] * p + b[0] * q,
        centre[1] + a[1] * p + b[1] * q,
        centre[2] + a[2] * p + b[2] * q,
      ]
      const normal: Vector = [position[0], position[1] - middle + 0.35, position[2]]
      // Dark inside and below, bright outside and on top.
      const depth = Math.min(1, Math.hypot(position[0], position[1] - middle, position[2]))
      const shade = 0.42 + 0.42 * depth + 0.16 * Math.max(-1, Math.min(1, position[1] - middle))
      return shape.corner(position, normal, [(p + 1) / 4, (q + 1) / 2], 1, shade)
    }
    shape.quad(corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1))
  }
  return shape.finish()
}

/** A date palm: a high thin trunk and long leaves that bend down. */
export function palmTree(leaves: number, parts: number): TreeShape {
  const shape = new ShapeWriter()
  const random = seededRandom(leaves * 7)
  const top = 3.1
  const sides = parts > 2 ? 7 : 3
  shape.trunk(
    [
      [0, -0.1, 0],
      [0.03, 1, 0.02],
      [0.06, 2.1, 0],
      [0, top, 0],
    ],
    0.13,
    0.085,
    sides,
  )
  for (let leaf = 0; leaf < leaves; leaf++) {
    const angle = leaf * 2.39996 + random() * 0.25
    // The youngest leaves in the middle stand up and the oldest hang down.
    const age = leaf / leaves
    const rise = 1.32 - age * 1.55
    const length = 1.3 + random() * 0.3
    const [c, s] = [Math.cos(angle), Math.sin(angle)]
    let last: readonly [number, number, number] | null = null
    let [away, up] = [0.05, top]
    for (let i = 0; i <= parts; i++) {
      const t = i / parts
      const slope = rise - t * 0.3 - t * t * 1.5
      if (i > 0) {
        away += (Math.cos(slope) * length) / parts
        up += (Math.sin(slope) * length) / parts
      }
      const half = 0.21
      const shade = 0.5 + 0.5 * Math.min(1, t * 1.6) - age * 0.18
      // Both halves of a leaf hang a little from the stem, like a roof.
      const corner = (d: -1 | 0 | 1): number =>
        shape.corner(
          [c * away - s * half * d, up - Math.abs(d) * 0.09, s * away + c * half * d],
          [c * 0.5 - s * d * 0.7, 1, s * 0.5 + c * d * 0.7],
          [0.75 + d * 0.25, t],
          1,
          shade,
        )
      const row = [corner(-1), corner(0), corner(1)] as const
      if (last) {
        shape.quad(last[0], last[1], row[1], row[0])
        shape.quad(last[1], last[2], row[2], row[1])
      }
      last = row
    }
  }
  return shape.finish()
}
