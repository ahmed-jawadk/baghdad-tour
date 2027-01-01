import type { Bone, Person } from './body.ts'
import { mushed } from './mush.ts'
import { rounder, type Quads } from './rounder.ts'
import {
  add,
  around,
  between,
  cross,
  dot,
  length,
  partly,
  scale,
  STILL,
  sub,
  times,
  turned,
  unit,
  type Quat,
  type Vec,
} from './vector.ts'

export type Side = 'L' | 'R'

/**
 * Moves the skeleton of a person, parents before children. `L` is the left side of the person, who looks at the
 * viewer, so it is on the right in the picture.
 */
export class Pose {
  private readonly person: Person
  private readonly bones: ReadonlyMap<string, Bone>
  /** How each bone is turned compared to the standing person. Bones that are not listed follow their parent. */
  private readonly turns = new Map<string, Quat>()

  constructor(person: Person) {
    this.person = person
    this.bones = new Map(person.bones.map((bone) => [bone.name, bone]))
  }

  private bone(name: string): Bone {
    const bone = this.bones.get(name)
    if (!bone) throw new Error(`The skeleton has no bone ${name}`)
    return bone
  }

  turnOf(name: string): Quat {
    const own = this.turns.get(name)
    if (own) return own
    const { parent } = this.bone(name)
    return parent ? this.turnOf(parent) : STILL
  }

  /** Where the beginning of a bone is now. */
  at(name: string): Vec {
    const { head, parent } = this.bone(name)
    if (!parent) return head
    return add(this.at(parent), turned(this.turnOf(parent), sub(head, this.bone(parent).head)))
  }

  end(name: string): Vec {
    const { head, tail } = this.bone(name)
    return add(this.at(name), turned(this.turnOf(name), sub(tail, head)))
  }

  /** Turns a bone, and everything that hangs on it, around an axis of the room. */
  turn(name: string, axis: Vec, degrees: number): this {
    this.turns.set(name, times(around(axis, degrees), this.turnOf(name)))
    return this
  }

  /** Spreads one turn over several bones, so that a back bends like a back. */
  bend(names: readonly string[], axis: Vec, degrees: number): this {
    for (const name of names) this.turn(name, axis, degrees / names.length)
    return this
  }

  /** Lets a line of bones point somewhere. `twist` turns them around themselves. */
  aim(names: readonly string[], way: Vec, twist = 0): this {
    const [first] = names
    if (!first) return this
    const last = this.bone(names.at(-1) ?? first)
    const now = turned(this.turnOf(first), sub(last.tail, this.bone(first).head))
    const turn = times(around(way, twist), between(now, way))
    const next = times(turn, this.turnOf(first))
    for (const name of names) this.turns.set(name, next)
    return this
  }

  /** Two long bones reach for a place. `towards` says where the elbow or knee points. */
  private reach(
    upper: readonly string[],
    lower: readonly string[],
    place: Vec,
    towards: Vec,
  ): void {
    const [a, b] = [upper[0] ?? '', lower[0] ?? '']
    const from = this.at(a)
    const long = length(sub(this.bone(b).head, this.bone(a).head))
    const short = length(sub(this.bone(lower.at(-1) ?? b).tail, this.bone(b).head))
    const way = sub(place, from)
    const far = Math.min(length(way), (long + short) * 0.999)
    const along = (long * long - short * short + far * far) / (2 * far)
    const aside = Math.sqrt(Math.max(0, long * long - along * along))
    const straight = unit(way)
    const out = unit(sub(towards, scale(straight, dot(towards, straight))))
    const joint = add(from, add(scale(straight, along), scale(out, aside)))
    this.aim(upper, sub(joint, from))
    this.hinge(upper, a, b, sub(add(from, scale(straight, far)), joint))
    this.aim(lower, sub(add(from, scale(straight, far)), this.at(b)))
  }

  /** Turns an upper arm or thigh around itself until its joint bends the way a real one does. */
  private hinge(upper: readonly string[], a: string, b: string, way: Vec): void {
    const axis = unit(sub(this.at(b), this.at(a)))
    // At rest both joints bend around the axis from side to side: a knee backwards, an elbow forwards.
    const knee = a.startsWith('upperleg')
    const rest = unit(sub(this.bone(b).head, this.bone(a).head))
    const bent = knee ? ([0, 0, -1] as const) : ([0, 0.25, 1] as const)
    const flat = (v: Vec): Vec => unit(sub(v, scale(axis, dot(v, axis))))
    const now = flat(turned(this.turnOf(a), sub(bent, scale(rest, dot(bent, rest)))))
    const wish = flat(way)
    const angle = Math.atan2(dot(cross(now, wish), axis), dot(now, wish))
    for (const name of upper) this.turn(name, axis, (angle * 180) / Math.PI)
  }

  /** The shoulder takes `share` of the movement, because an arm never lifts without its shoulder blade. */
  arm(side: Side, wrist: Vec, elbow: Vec, share = 0.3): this {
    const upper = [`upperarm01.${side}`, `upperarm02.${side}`]
    const lower = [`lowerarm01.${side}`, `lowerarm02.${side}`]
    const [blade, collar] = [`shoulder01.${side}`, `clavicle.${side}`]
    const still = this.turnOf(collar)
    this.reach(upper, lower, wrist, elbow)
    for (let round = 0; round < 3; round++) {
      // The shoulder moves the arm too, so the arm has to reach again.
      const lifted = this.turnOf(upper[0] ?? '')
      this.turns.set(collar, partly(still, lifted, share * 0.4))
      this.turns.set(blade, partly(still, lifted, share))
      this.reach(upper, lower, wrist, elbow)
    }
    return this
  }

  leg(side: Side, ankle: Vec, knee: Vec): this {
    this.reach(
      [`upperleg01.${side}`, `upperleg02.${side}`],
      [`lowerleg01.${side}`, `lowerleg02.${side}`],
      ...([ankle, knee] as const),
    )
    return this
  }

  /** Points the fingers along `way` with the palm towards `palm`. */
  hand(side: Side, way: Vec, palm: Vec): this {
    const name = `wrist.${side}`
    const along = unit(sub(this.bone(`finger3-1.${side}`).head, this.bone(name).head))
    // The four knuckles lie side by side, and the palm looks away from both directions.
    const across = sub(this.bone(`finger2-1.${side}`).head, this.bone(`finger5-1.${side}`).head)
    const face = unit(scale(cross(along, across), side === 'L' ? 1 : -1))
    const turn = frame(along, face, way, palm)
    // The two bones of a real forearm roll around each other, so half of the twist happens before the wrist.
    const forearm = `lowerarm02.${side}`
    const axis = unit(sub(this.end(forearm), this.at(forearm)))
    const now = this.turnOf(forearm)
    const twist = times(turn, [-now[0], -now[1], -now[2], now[3]])
    const rolled = 2 * Math.atan2(dot([twist[0], twist[1], twist[2]], axis), twist[3])
    const short = Math.atan2(Math.sin(rolled), Math.cos(rolled))
    this.turn(forearm, axis, (short * 90) / Math.PI)
    this.turns.set(name, turn)
    return this
  }

  /** Points the toes along `way` with the sole towards `sole`. */
  foot(side: Side, way: Vec, sole: Vec): this {
    const name = `foot.${side}`
    const { head } = this.bone(name)
    const toe = this.bone(`toe2-1.${side}`).head
    this.turns.set(name, frame([toe[0] - head[0], 0, toe[2] - head[2]], [0, -1, 0], way, sole))
    return this
  }

  /** Bends the joints of a finger, 1 is the thumb. Positive closes the hand. */
  finger(side: Side, number: number, degrees: readonly number[], spread = 0): this {
    const [knuckle2, knuckle5] = [this.at(`finger2-1.${side}`), this.at(`finger5-1.${side}`)]
    const wrist = this.at(`wrist.${side}`)
    const middle = this.at(`finger3-1.${side}`)
    const palm = unit(
      scale(cross(sub(middle, wrist), sub(knuckle2, knuckle5)), side === 'L' ? 1 : -1),
    )
    const first = `finger${number}-1.${side}`
    // One axis for the whole finger: in a fist the tip points back, and its own direction would bend it the wrong way.
    const axis = cross(sub(this.end(first), this.at(first)), palm)
    degrees.forEach((angle, i) => {
      const name = `finger${number}-${i + 1}.${side}`
      if (i === 0 && spread) this.turn(name, palm, spread)
      this.turn(name, axis, angle)
    })
    return this
  }

  /** The smooth skin of the whole body, moved by `by`. */
  skin(by: Vec = [0, 0, 0]): Quads {
    const corners = this.corners().map((v, i) => v + (by[(i % 3) as 0] ?? 0))
    return rounder({ corners, quads: this.person.quads })
  }

  /** The same turn can be written in two ways. All bones use the one that is closest to their parent. */
  private steady(name: string): Quat {
    const q = this.turnOf(name)
    const { parent } = this.bone(name)
    const above = parent ? this.steady(parent) : STILL
    const same = q[0] * above[0] + q[1] * above[1] + q[2] * above[2] + q[3] * above[3]
    return same < 0 ? [-q[0], -q[1], -q[2], -q[3]] : q
  }

  /** Every corner where the skin is now. */
  corners(): Float64Array {
    const { corners, quads, bones, weights } = this.person
    const count = corners.length / 3
    // Real and dual part of a moving turn. Blending these keeps elbows and wrists round, which plain averages don't.
    const sums = new Float64Array(count * 8)
    for (const { name, head } of bones) {
      const list = weights[name]
      if (!list) continue
      const q = this.steady(name)
      const [tx, ty, tz] = sub(this.at(name), turned(q, head))
      const d = times([tx * 0.5, ty * 0.5, tz * 0.5, 0], q)
      const both = [...q, ...d]
      for (const [corner, share] of list) {
        const first = corner * 8
        for (let i = 0; i < 8; i++)
          sums[first + i] = (sums[first + i] ?? 0) + (both[i] ?? 0) * share
      }
    }
    const moved = corners.slice()
    for (let corner = 0; corner < count; corner++) {
      const part = sums.subarray(corner * 8, corner * 8 + 8)
      const size = Math.hypot(part[0] ?? 0, part[1] ?? 0, part[2] ?? 0, part[3] ?? 0)
      if (size < 1e-6) continue
      const [x = 0, y = 0, z = 0, w = 1, dx = 0, dy = 0, dz = 0, dw = 0] = part.map((v) => v / size)
      const q: Quat = [x, y, z, w]
      const shift = times([dx, dy, dz, dw], [-x, -y, -z, w])
      const place = turned(q, [
        corners[corner * 3] ?? 0,
        corners[corner * 3 + 1] ?? 0,
        corners[corner * 3 + 2] ?? 0,
      ])
      moved.set(add(place, [shift[0] * 2, shift[1] * 2, shift[2] * 2]), corner * 3)
    }
    return mushed({ corners, quads }, moved, 14)
  }
}

/** The turn that brings two directions onto two others. The first one is kept exactly. */
function frame(along: Vec, face: Vec, way: Vec, wish: Vec): Quat {
  const first = between(along, way)
  const axis = unit(way)
  const flat = (v: Vec): Vec => unit(sub(v, scale(axis, dot(v, axis))))
  const [now, then] = [flat(turned(first, face)), flat(wish)]
  const angle = Math.atan2(dot(cross(now, then), axis), dot(now, then))
  return times(around(axis, (angle * 180) / Math.PI), first)
}
