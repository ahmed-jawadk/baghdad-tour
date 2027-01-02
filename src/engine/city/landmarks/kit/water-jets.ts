/** Fountains. The shader in look/lattice.ts lets the drops run, so the water moves. */
import { LATTICES } from '@/engine/city/build/lattices.ts'
import { rgb } from '@/engine/city/build/mesh-writer.ts'
import type { Local, Shaper } from './shaper.ts'
import type { Stuff } from './stuff.ts'

const SPRAY = LATTICES.indexOf('spray')
const WHITE = rgb('#f2f8f8')

/**
 * `thread` are metres around the jet, `way` is how far the water has come, and `share` turns from 0 at the pipe to 1
 * where only mist is left.
 */
const water = (
  place: (along: number, up: number) => readonly [thread: number, way: number, share: number],
): Stuff => ({
  colour: WHITE,
  surface: 'plain',
  detail: (along, up) => {
    const [thread, way, share] = place(along, up)
    return [thread, way, SPRAY, share]
  },
})

/** One jet that rises straight up and opens a little at its top. Write it into the lattice mesh. */
export function addJet(lattice: Shaper, [right, front, up]: Local, high: number): void {
  const thick = 0.035 + high * 0.007
  const stuff = water((along, at) => [along, at - up, (at - up) / high])
  lattice.turned(
    [right, front, up],
    [
      [0, thick * 0.7],
      [high * 0.55, thick * 1.5],
      [high * 0.86, thick * 3.4],
      [high * 0.97, thick * 2.6],
      [high, 0.02],
    ],
    7,
    stuff,
  )
}

/** Jets that leave one point and fall to both sides in bows, like a peacock's tail. `turn` is their direction. */
export function addFan(
  lattice: Shaper,
  [right, front, up]: Local,
  { high, wide, count, turn }: { high: number; wide: number; count: number; turn: number },
): void {
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  const pieces = 9
  for (let i = 0; i < count; i++) {
    const lean = (i / (count - 1)) * 2 - 1
    // The steepest ones rise highest and land closest.
    const top = high * (1 - 0.35 * lean * lean)
    const at = (t: number): Local => {
      const away = lean * wide * t
      return [right + c * away, front + s * away, up + 4 * top * t * (1 - t)]
    }
    for (let k = 0; k < pieces; k++) {
      const [from, to] = [k / pieces, (k + 1) / pieces]
      const thick = 0.045 + from * 0.07
      const stuff = water((along) => [i * 0.4, from * (top + wide) + along, from])
      lattice.rod(at(from), at(to), thick, stuff, 4)
    }
  }
}
