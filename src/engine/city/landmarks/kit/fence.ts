/** The fence of old government buildings: brick posts with round caps, and dark iron bars between them. */
import type { Ring } from '@/engine/city/build/lathe.ts'
import { at } from '@/shared/outline.ts'
import type { Solid } from '../model.ts'
import { Facade } from './facade.ts'
import type { Shaper } from './shaper.ts'
import type { Stuff } from './stuff.ts'

/** Metres, read from the photo of جامع الأزبك. */
const FENCE = { post: 0.8, high: 2.1, every: 4.6, foot: 0.45, bars: 1.95, apart: 0.16 } as const
/** From far away only every fourth bar is drawn, a little thicker. */
const COARSE = 4

/** Height and radius of a round lamp, from its foot. */
const GLOBE = [0, 0.15, 0.3, 0.5, 0.7, 0.85, 1].map((share): Ring => [
  share * 0.44,
  Math.max(0.02, Math.sin(share * Math.PI) * 0.22),
])

interface Stuffs {
  readonly post: Stuff
  readonly edge: Stuff
  readonly bars: Stuff
  /** A round lamp on every post, instead of its cap. */
  readonly globe?: Stuff
}

export function addFence(
  model: Shaper,
  { near, far }: { readonly near: Shaper; readonly far: Shaper },
  line: readonly number[],
  { post, edge, bars, globe }: Stuffs,
): Solid[] {
  const solids: Solid[] = []
  for (let i = 0; i + 3 < line.length; i += 2) {
    const ends = [
      [at(line, i), at(line, i + 1)],
      [at(line, i + 2), at(line, i + 3)],
    ] as const
    const piece = new Facade(model, ...ends)
    const { length } = piece
    const gaps = Math.max(1, Math.round(length / FENCE.every))
    const wide = length / gaps
    for (let k = 0; k <= gaps; k++)
      addPost(model, piece.place(k * wide, 0, 0), { post, edge, globe })
    piece.box(length / 2, -0.3, -0.15, [length, 0.3, FENCE.foot + 0.3], post, true)
    for (const up of [0.7, 1.7]) piece.box(length / 2, up, -0.025, [length, 0.05, 0.05], bars, true)
    const count = Math.floor(length / FENCE.apart)
    const [fine, simple] = [new Facade(near, ...ends), new Facade(far, ...ends)]
    for (let k = 1; k < count; k++) {
      // The posts hide the bars that would run through them.
      const along = k * FENCE.apart
      const aside = Math.abs(along / wide - Math.round(along / wide)) * wide
      if (aside < FENCE.post / 2) continue
      const high = FENCE.bars - FENCE.foot
      fine.box(along, FENCE.foot, -0.015, [0.03, 0.03, high], bars, true)
      if (k % COARSE === 0) simple.box(along, FENCE.foot, -0.02, [0.06, 0.04, high], bars, true)
    }
    const ring = [
      ...[piece.place(0, 0, 0.2), piece.place(length, 0, 0.2)],
      ...[piece.place(length, 0, -0.2), piece.place(0, 0, -0.2)],
    ].flatMap(([right, front]) => [right, front])
    solids.push({ ring: model.worldRing(ring), foot: -0.5, top: FENCE.high })
  }
  return solids
}

function addPost(
  model: Shaper,
  [right, front]: readonly [number, number, number],
  { post, edge, globe }: Pick<Stuffs, 'post' | 'edge' | 'globe'>,
): void {
  const { post: wide, high } = FENCE
  model.box([right, front, -0.3], [wide, wide, high + 0.3], post)
  model.box([right, front, high], [wide + 0.16, wide + 0.16, 0.16], edge, { floor: true })
  if (globe) {
    model.turned([right, front, high + 0.14], GLOBE, 10, globe)
    return
  }
  const radius = wide / 2
  model.turned(
    [right, front, high + 0.16],
    [
      [0, radius],
      [0.22, radius * 0.95],
      [0.42, radius * 0.7],
      [0.55, radius * 0.36],
      [0.6, 0.01],
    ],
    12,
    post,
  )
}
