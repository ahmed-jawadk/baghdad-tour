import type { Clay } from './clay.ts'
import { onto, seam, type Region } from './cloth.ts'
import type { Pose } from './pose.ts'
import { add, cross, dot, scale, sub, unit, type Vec } from './vector.ts'

/** A head with its own directions, measured from the middle between both eyes. Metres. */
export class Head {
  readonly eyes: Vec
  readonly up: Vec
  readonly ahead: Vec
  /** To the left side of the person. */
  readonly left: Vec

  constructor(pose: Pose, move: Vec = [0, 0, 0]) {
    const [left, right] = [pose.at('eye.L'), pose.at('eye.R')]
    this.eyes = add(scale(add(left, right), 0.5), move)
    this.left = unit(sub(left, right))
    const rough = sub(pose.end('head'), pose.at('head'))
    this.up = unit(sub(rough, scale(this.left, dot(rough, this.left))))
    this.ahead = cross(this.left, this.up)
  }

  place(left: number, up: number, ahead: number): Vec {
    const { eyes } = this
    return add(add(add(eyes, scale(this.left, left)), scale(this.up, up)), scale(this.ahead, ahead))
  }

  /** Where a place is: to the left, up and ahead. */
  seen(x: number, y: number, z: number): Vec {
    const from = sub([x, y, z], this.eyes)
    return [dot(from, this.left), dot(from, this.up), dot(from, this.ahead)]
  }
}

/** The body has an open mouth inside. A statue has closed lips, so clay goes behind them. */
export function closeMouth(clay: Clay, head: Head, pose: Pose, move: Vec = [0, 0, 0]): void {
  const [upper, lower] = [pose.end('oris05'), pose.end('oris01')]
  const [, up, ahead] = head.seen(...add(scale(add(upper, lower), 0.5), move))
  clay.work((d, x, y, z) => {
    const [a, b, c] = head.seen(x, y, z)
    if (Math.abs(a) > 0.06 || Math.abs(b - up) > 0.06) return d
    // It follows the round teeth, a few millimetres behind the lips.
    const teeth = ahead - 0.007 - a * a * 14
    const plug = Math.max(
      c - teeth,
      teeth - 0.03 - c,
      Math.abs(a) - 0.034,
      Math.abs(b - up) - 0.022,
    )
    return Math.min(d, plug)
  })
  clay.solid()
}

/** Large eyes with a clear rim, as the sculptors of Baghdad make them after Sumerian statues. */
export function drawEyes(clay: Clay, head: Head, size = 1): void {
  for (const side of [-1, 1]) {
    const arc = (high: number, wide: number): Vec[] =>
      Array.from({ length: 13 }, (_, i) => {
        const t = (i / 12) * 2 - 1
        const across = side * 0.033 + t * wide * size
        const up = high * size * (1 - t * t) - 0.001
        // The eye lies on the round head, so its outer corner is further back.
        return head.place(across, up, 0.021 - Math.max(0, side * t) * 0.011 - Math.abs(t) * 0.002)
      })
    seam(clay, arc(0.0095, 0.0185), 0.0062, 0.0042)
    seam(clay, arc(-0.0075, 0.0185), 0.0055, 0.003)
  }
}

export interface Hair {
  /** Metres above the eyes where the hair begins on the forehead. */
  readonly line: number
  /** Metres below the eyes where it ends at the back. */
  readonly end: number
  readonly thick: number
  /** Strands around the head, and how deep they are cut. */
  readonly strands: number
  readonly deep: number
  /** How much thicker it becomes towards the neck. */
  readonly full: number
  /** True when the ears are covered. */
  readonly ears: boolean
}

/** Hair that follows the head, with strands that run down from its crown. */
export function addHair(clay: Clay, head: Head, hair: Hair): void {
  const body = clay.copy().soften(0.012)
  const region: Region = (x, y, z) => {
    const [a, b, c] = head.seen(x, y, z)
    // The edge runs over the forehead, down in front of the ears and to the neck.
    const temple = -0.052 + 0.25 * Math.max(0, b - hair.line * 0.4)
    const front = Math.min(
      hair.line + 0.25 * Math.abs(a) - b,
      c - temple - (hair.ears ? -0.014 : -0.022),
    )
    const inside = Math.max(front, -b - hair.end)
    // Below the ears it hangs straight down and does not follow the shoulders.
    const straight = Math.hypot(a * 0.95, c + 0.072) - 0.11 + 0.12 * Math.max(0, -b - 0.06)
    // Short hair leaves the ears free.
    const ear = hair.ears ? -1 : 0.034 - Math.hypot(Math.abs(a) - 0.082, b + 0.018, c + 0.082)
    return Math.max(inside, ear, straight - 2 * Math.max(0, b + 0.04))
  }
  // Thicker at the back of the neck, where it hangs free.
  clay.work((d, x, y, z, i) => {
    const edge = region(x, y, z)
    if (edge > 0.03) return d
    const [a, b, c] = head.seen(x, y, z)
    const angle = Math.atan2(a, c + 0.065)
    const wave = Math.cos(angle * hair.strands + b * 25 * Math.sign(a))
    const fuller = 1 + Math.max(0, 0.04 - b) * hair.full
    // Thin where it begins, so that it grows out of the head instead of sitting on it like a helmet.
    const grown = 0.3 + 0.7 * Math.min(1, Math.max(0, -edge) / 0.035)
    const near =
      (body.field[i] ?? 0) -
      hair.thick * fuller * grown +
      hair.deep * wave * Math.min(1, Math.hypot(a, c + 0.065) / 0.06)
    return Math.min(d, Math.max(near, edge * 0.8))
  })
}

/** A band around the head, pressed onto the hair. `high` is metres above the eyes, and `slanted` raises its back. */
export function addBand(
  clay: Clay,
  head: Head,
  high: number,
  slanted: number,
  wide: number,
  thick: number,
): void {
  const ring = Array.from({ length: 61 }, (_, i): Vec[] => {
    const angle = (i / 60) * Math.PI * 2
    const [aside, front] = [Math.sin(angle), Math.cos(angle)]
    const far = head.place(aside * 0.2, high - slanted * front, front * 0.2 - 0.07)
    return onto(clay, [far], sub(head.place(0, high - slanted * front, -0.07), far))
  }).flat()
  seam(clay, ring, wide, thick)
}
