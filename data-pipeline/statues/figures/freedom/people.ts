import { person, type Person } from '../../body.ts'
import { Clay } from '../../clay.ts'
import { ball, both, boxAround, crumple, dress, either, seam, type Region } from '../../cloth.ts'
import { addHair, closeMouth, drawEyes, Head, type Hair } from '../../head.ts'
import { reshaped } from '../../parts.ts'
import { Pose, type Side } from '../../pose.ts'
import { add, around, mix, scale, sub, times, unit, type Quat, type Vec } from '../../vector.ts'
import type { Cast, Wall } from '../../wall.ts'

const MAN = {
  'macrodetails/caucasian-male-young': 0.8,
  'macrodetails/caucasian-male-old': 0.2,
  'macrodetails/universal-male-young-maxmuscle-averageweight': 0.5,
  'macrodetails/universal-male-young-averagemuscle-averageweight': 0.5,
} as const
const WOMAN = {
  'macrodetails/caucasian-female-young': 1,
  'macrodetails/universal-female-young-averagemuscle-averageweight': 1,
} as const
/** Everything that npm run statues:download has to get for these figures. */
export const PEOPLE = { ...MAN, ...WOMAN } as const

/** Cubes for a person of living size. On the wall they become about three times larger. */
const CELL = 0.0075
const STILL_HEAD: Vec = [0, -0.02, -0.08]

const bodies = new Map<object, Person>()
/** The body of a man or a woman who stands on the ground. Reading the files takes a while, so it is kept. */
function bodyOf(shapes: Readonly<Record<string, number>>): Person {
  const known = bodies.get(shapes)
  if (known) return known
  const body = person(shapes)
  const low = body.quads.reduce(
    (least, corner) => Math.min(least, body.corners[corner * 3 + 1] ?? 0),
    Infinity,
  )
  const standing = reshaped(body, ([x, y, z]): Vec => [x, y - low, z])
  bodies.set(shapes, standing)
  return standing
}

const once = <K, V>(make: (key: K) => V): ((key: K) => V) => {
  const made = new Map<K, V>()
  return (key) => {
    const known = made.get(key)
    if (known !== undefined) return known
    const next = make(key)
    made.set(key, next)
    return next
  }
}

export type HeadKind = 'man' | 'woman' | 'helmet' | 'bald'

const HAIR: Readonly<Record<'man' | 'woman' | 'bald', Hair>> = {
  man: { line: 0.06, end: 0.09, thick: 0.014, strands: 15, deep: 0.003, full: 0, ears: false },
  woman: { line: 0.055, end: 0.2, thick: 0.02, strands: 17, deep: 0.004, full: 0.4, ears: true },
  bald: { line: 0.075, end: 0.05, thick: 0.005, strands: 15, deep: 0.001, full: 0, ears: false },
}

/** Long calm faces with large eyes and a strong line from the brows to the nose, as Jawad Saleem made them. */
export const headOf = once((kind: HeadKind): Cast => {
  const body = reshaped(bodyOf(kind === 'woman' ? WOMAN : MAN), ([x, y, z]): Vec => [
    x * 0.95,
    y > 1.4 ? 1.4 + (y - 1.4) * 1.08 : y,
    z,
  ])
  const pose = new Pose(body)
  const head = new Head(pose)
  const clay = new Clay(
    add(head.eyes, [-0.17, -0.25, -0.26]),
    add(head.eyes, [0.17, 0.2, 0.1]),
    0.0055,
  ).cast(pose.skin())
  closeMouth(clay, head, pose)
  // Neck and shoulders belong to the body below.
  const jaw: Region = (x, y, z) => {
    const [, b, c] = head.seen(x, y, z)
    return 0.15 * (0.03 - c) - 0.13 - b
  }
  addHair(clay, head, HAIR[kind === 'helmet' ? 'bald' : kind])
  clay.work((d, x, y, z) => Math.max(d, jaw(x, y, z)))
  drawEyes(clay, head, 1.25)
  for (const side of [-1, 1]) {
    const brow = (
      [
        [0.006, 0],
        [0.022, 0.012],
        [0.04, 0.013],
        [0.056, 0.004],
      ] as const
    ).map(([a, up]) => head.place(side * a, 0.014 + up, 0.036 - a * a * 6))
    seam(clay, brow, 0.009, 0.006)
  }
  if (kind === 'helmet') addHelmet(clay, head)
  return { clay, origin: add(head.eyes, STILL_HEAD) }
})

/** The round helmet of the soldier, low in his neck. */
function addHelmet(clay: Clay, head: Head): void {
  clay.work((d, x, y, z) => {
    const [a, b, c] = head.seen(x, y, z)
    const round = (Math.hypot(a / 0.098, (b - 0.03) / 0.125, (c + 0.085) / 0.122) - 1) * 0.1
    // It is open in front of his face.
    const face = Math.min(0.045 + 0.1 * Math.max(0, c) - b, c + 0.045)
    return Math.min(d, Math.max(round, face, -0.085 - b))
  })
}

export type HandKind = 'open' | 'fist' | 'flat'

/** A right hand with its fingers up and the palm towards the viewer. Mirrored, it is a left hand. */
export const handOf = once((kind: HandKind): Cast => {
  const pose = new Pose(bodyOf(MAN))
  pose.arm('R', [-0.44, 1.62, 0.02], [-0.3, -1, 0], 0.2).hand('R', [0, 1, 0], [0, 0, 1])
  closeHand(pose, 'R', kind)
  const wrist = pose.at('wrist.R')
  const clay = new Clay(
    add(wrist, [-0.15, -0.07, -0.1]),
    add(wrist, [0.15, 0.24, 0.12]),
    0.0055,
  ).cast(pose.skin())
  clay.work((d) => d - 0.005)
  return { clay, origin: wrist }
})

function closeHand(pose: Pose, side: Side, kind: HandKind): void {
  const mirror = side === 'L' ? -1 : 1
  for (const finger of [2, 3, 4, 5]) {
    if (kind === 'fist') pose.finger(side, finger, [72, 88, 54])
    else pose.finger(side, finger, [4, 6, 4], kind === 'open' ? (3.4 - finger) * 11 * mirror : 0)
  }
  if (kind === 'fist') pose.finger(side, 1, [30, 35, 30])
  else if (kind === 'open') pose.finger(side, 1, [0, 0, 0], -22 * mirror)
}

export interface Arm {
  readonly wrist: Vec
  /** Where the elbow points. */
  readonly elbow: Vec
  readonly hand?: HandKind
  /** Where the fingers and the palm point. Without them, the hand follows the arm. */
  readonly way?: Vec
  readonly palm?: Vec
}
export interface Leg {
  readonly ankle: Vec
  readonly knee: Vec
  readonly toes: Vec
}

/** How somebody stands on the wall. All places are metres on the wall. `R` is the right side of the person. */
export interface Stance {
  /** How many times larger than a living person. */
  readonly size: number
  /** The middle between both hip joints. */
  readonly hip: Vec
  /** Degrees around the upright axis. 180 shows the back. */
  readonly yaw?: number
  /** Degrees that the whole body leans in the wall, anticlockwise. */
  readonly lean?: number
  /** Degrees that only the back bends, anticlockwise, and towards the viewer. */
  readonly bend?: readonly [aside: number, ahead: number]
  /** How much longer than real the back, the arms and the legs are. */
  readonly long?: readonly [back: number, arms: number, legs: number]
  readonly arms?: Readonly<Partial<Record<Side, Arm>>>
  readonly legs?: Readonly<Partial<Record<Side, Leg>>>
  /** Nothing of the body below this share of the height of the hips. */
  readonly above?: number
  /** True when cloth hides the muscles of the chest as well. */
  readonly shirt?: boolean
}

const FLAT = 0.62

/** Metres that every body is stouter than a living one, because thin arms would look like wire from below. */
const STOUT = 0.009

/** Where a head goes, how large it is and how it is turned. */
export interface Look {
  readonly kind: HeadKind
  readonly at: Vec
  readonly size: number
  readonly turn?: Quat
}

/** Puts a person on the wall: body, neck and head. */
export function addPerson(wall: Wall, stance: Stance, look?: Look): void {
  const { cast, neck } = bodyIn(stance)
  wall.put(cast, { at: stance.hip, size: stance.size })
  if (look) addHead(wall, look, neck)
}

export function addHead(wall: Wall, { kind, at, size, turn = turnBy(0) }: Look, neck?: Vec): void {
  const thick = 0.058 * size
  if (neck)
    wall.limb([
      [neck[0], neck[1] - 0.05 * size, neck[2] - 0.04 * size, thick * 1.15],
      [...mix(neck, at, 0.75), thick],
    ])
  wall.put(headOf(kind), { at, size, turn, melt: 0.03 })
}

/** A whole person without a head, in trousers. */
function bodyIn(stance: Stance): { cast: Cast; neck: Vec } {
  const { size, hip, yaw = 0, lean = 0, bend = [0, 0], long = [1, 1, 1] } = stance
  const man = stretched(bodyOf(MAN), long)
  const pose = new Pose(man)
  pose.turn('root', [0, 1, 0], yaw).turn('root', [0, 0, 1], lean)
  const spine = ['spine05', 'spine04', 'spine03', 'spine02', 'spine01']
  pose.bend(spine, [0, 0, 1], bend[0]).bend(spine, [1, 0, 0], bend[1])
  const middle = mix(pose.at('upperleg01.L'), pose.at('upperleg01.R'), 0.5)
  const here = (place: Vec): Vec => {
    const [x, y, z] = scale(sub(place, hip), 1 / size)
    return add(middle, [x, y, z / FLAT])
  }
  for (const side of ['R', 'L'] as const) {
    const [arm, leg] = [stance.arms?.[side], stance.legs?.[side]]
    if (leg) {
      pose.leg(side, here(leg.ankle), leg.knee)
      pose.foot(side, leg.toes, [0, -1, 0])
    }
    if (!arm) continue
    pose.arm(side, here(arm.wrist), arm.elbow, 0.35)
    const along = unit(sub(pose.at(`wrist.${side}`), pose.at(`lowerarm02.${side}`)))
    pose.hand(side, arm.way ?? along, arm.palm ?? [0, 0, 1])
    closeHand(pose, side, arm.hand ?? 'flat')
  }
  const skin = pose.skin()
  const clay = new Clay(...around3(skin.corners, skin.quads, 0.05), CELL).cast(skin)
  const neck = pose.at('neck02')
  const skull = ball(
    add(pose.at('head'), scale(sub(pose.end('head'), pose.at('head')), 0.4)),
    [0.14, 0.16, 0.15],
  )
  const waist = pose.at('spine04')
  const upright = unit(sub(pose.at('spine01'), waist))
  const below: Region = (x, y, z) =>
    (x - waist[0]) * upright[0] + (y - waist[1]) * upright[1] + (z - waist[2]) * upright[2]
  const soft = clay.under(0.03)
  const hands = either(
    ...(['L', 'R'] as const).map((side) => ball(pose.at(`finger3-1.${side}`), [0.13, 0.13, 0.13])),
  )
  const clothed: Region = stance.shirt ? () => -1 : below
  dress(clay, soft, stance.shirt ? 0.024 : 0.014, clothed, 0.01)
  crumple(clay, {
    region: both(clothed, (x, y, z) => -hands(x, y, z)),
    ...{ way: [0.1, 1, 0], every: 0.045, long: 0.26, deep: stance.shirt ? 0.006 : 0.0045 },
  })
  clay.work((d) => d - STOUT)
  clay.work((d, x, y, z) => Math.max(d, -skull(x, y, z)))
  if (stance.above !== undefined) {
    const floor = middle[1] * stance.above
    clay.work((d, _, y) => Math.max(d, floor - y))
  }
  const back = add(hip, scale(sub(neck, middle), size))
  return {
    cast: { clay, origin: middle },
    neck: [back[0], back[1], hip[2] + (neck[2] - middle[2]) * size * FLAT],
  }
}

/** The box around all corners that belong to the skin. */
function around3(corners: Float64Array, quads: Uint32Array, reach: number): [Vec, Vec] {
  const [low, high] = [
    [9, 9, 9],
    [-9, -9, -9],
  ]
  for (const corner of quads)
    for (const axis of [0, 1, 2]) {
      const v = corners[corner * 3 + axis] ?? 0
      low[axis] = Math.min(low[axis] ?? v, v)
      high[axis] = Math.max(high[axis] ?? v, v)
    }
  return boxAround([low, high] as unknown as Vec[], reach)
}

/** The figures of Jawad Saleem have longer backs, arms or legs than a living person. */
function stretched(body: Person, [back, arms, legs]: readonly [number, number, number]): Person {
  const at = (name: string): Vec => body.bones.find((b) => b.name === name)?.head ?? [0, 0, 0]
  const [hip, shoulder, wrist] = [at('upperleg01.L'), at('upperarm01.L'), at('wrist.L')]
  const way = unit(sub(wrist, shoulder))
  return reshaped(body, ([x, y, z]): Vec => {
    // Both arms hang slanted, and grow only along themselves.
    const mirror = x < 0 ? -1 : 1
    const from = sub([x * mirror, y, z], shoulder)
    const along = from[0] * way[0] + from[1] * way[1] + from[2] * way[2]
    const aside = Math.hypot(...sub(from, scale(way, along)))
    const own = aside < 0.16 && x * mirror > shoulder[0] ? Math.max(0, along) : 0
    const [ax, ay, az] = scale(way, own * (arms - 1))
    const up = y + ay
    const high =
      up < hip[1] && own === 0
        ? (up - hip[1]) * legs
        : (Math.min(up, shoulder[1]) - hip[1]) * (own > 0 ? 1 : back) +
          Math.max(0, up - shoulder[1])
    const lifted = own > 0 ? (shoulder[1] - hip[1]) * (back - 1) : 0
    return [x + ax * mirror, hip[1] + high + lifted, z + az]
  })
}

/** Turns for heads and hands: first around the upright axis, then nodding, then in the wall. */
export const turnBy = (yaw: number, nod = 0, tilt = 0): Quat =>
  times(around([0, 0, 1], tilt), times(around([1, 0, 0], nod), around([0, 1, 0], yaw)))
