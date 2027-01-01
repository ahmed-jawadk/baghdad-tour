/**
 * Sculpts the statues and saves them for the game. This is only needed after a change in this folder, because the
 * finished files are in git:
 *   npm run statues                 all of them, two at a time
 *   npm run statues -- shahryar     only this one
 */
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js'
import { encodeStatue } from '../../src/shared/statue.ts'
import { log } from '../lib/log.ts'
import type { Surface } from './clay.ts'
import { FIGURES, type Figure } from './figures/all.ts'

const FOLDER = fileURLToPath(new URL('../../src/assets/statues/', import.meta.url))
/** Triangles of the version that stands there from far away. */
const FAR_TRIANGLES = 2400
/** One block of clay needs about 2 GB of memory, so only a few are made at the same time. */
const AT_ONCE = 2

/** Fewer triangles where the surface is flat, and all of them where a face or a hand needs them. */
function simpler({ position, normal, index, hollow }: Surface, triangles: number): Surface {
  const [next] = MeshoptSimplifier.simplifyWithAttributes(
    index,
    position,
    3,
    normal,
    3,
    [0.4, 0.4, 0.4],
    null,
    triangles * 3,
    1,
  )
  return { position, normal, index: next, hollow }
}

async function make(name: string, { sculpt, cell, scale, triangles }: Figure): Promise<void> {
  await MeshoptSimplifier.ready
  const surface = sculpt(cell).solid().surface()
  for (let i = 0; i < surface.position.length; i++)
    surface.position[i] = (surface.position[i] ?? 0) * scale
  mkdirSync(FOLDER, { recursive: true })
  for (const [file, most] of [
    [name, triangles],
    [`${name}-far`, FAR_TRIANGLES],
  ] as const) {
    const skin = simpler(surface, most)
    const packed = gzipSync(encodeStatue(skin), { level: 9 })
    writeFileSync(`${FOLDER}${file}.bin`, packed)
    log(`${file}: ${skin.index.length / 3} triangles, ${Math.round(packed.length / 1024)} KB`)
  }
}

const names = process.argv.slice(2)
const wanted = names.length > 0 ? names : Object.keys(FIGURES)
if (wanted.length === 1) {
  const [name = ''] = wanted
  const figure = FIGURES[name]
  if (!figure)
    throw new Error(`Unknown statue "${name}". Use one of: ${Object.keys(FIGURES).join(', ')}`)
  await make(name, figure)
} else {
  const script = fileURLToPath(import.meta.url)
  const waiting = [...wanted]
  const worker = async (): Promise<void> => {
    for (let name = waiting.shift(); name; name = waiting.shift()) {
      const run = spawn(process.execPath, [script, name], { stdio: 'inherit' })
      const code = await new Promise((done) => run.on('close', done))
      if (code !== 0) throw new Error(`${name} could not be built`)
    }
  }
  await Promise.all(Array.from({ length: AT_ONCE }, worker))
}
