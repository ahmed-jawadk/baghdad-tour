import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

/** Writing as black and white pictures. Made by letters.ts. */
export interface Letters {
  readonly wide: number
  readonly high: number
  /** For every line its rows from the top, each as lengths of empty and filled places in turn. */
  readonly lines: readonly (readonly (readonly number[])[])[]
}

export const LETTERS_FILE = fileURLToPath(new URL('./mutanabbi-letters.json', import.meta.url))

/** Asks a line of writing how much ink is at a place, from 0 to 1. Both numbers run from 0 to 1, from the top left. */
export function reliefOf(line: number): (across: number, down: number) => number {
  const { wide, high, lines } = JSON.parse(readFileSync(LETTERS_FILE, 'utf8')) as Letters
  const ink = new Uint8Array(wide * high)
  lines[line]?.forEach((runs, row) => {
    let at = row * wide
    runs.forEach((long, i) => {
      if (i % 2) ink.fill(1, at, at + long)
      at += long
    })
  })
  const dot = (i: number, j: number): number =>
    i < 0 || j < 0 || i >= wide || j >= high ? 0 : (ink[j * wide + i] ?? 0)
  return (across, down) => {
    const [u, v] = [across * wide - 0.5, down * high - 0.5]
    const [i, j] = [Math.floor(u), Math.floor(v)]
    const [a, b] = [u - i, v - j]
    return (
      (dot(i, j) * (1 - a) + dot(i + 1, j) * a) * (1 - b) +
      (dot(i, j + 1) * (1 - a) + dot(i + 1, j + 1) * a) * b
    )
  }
}
