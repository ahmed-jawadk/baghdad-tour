/** Gets the human body of MakeHuman, which is CC0. Files that already exist are kept. */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { log } from '../lib/log.ts'
import { BODY_FILES, SOURCE } from './body.ts'
import { FIGURES } from './figures/all.ts'

/** One fixed version, so that every computer builds the same statues. */
const COMMIT = 'a8bc2d54ff0ac92e78ff71431b1023eda42bf482'
const ADDRESS = `https://raw.githubusercontent.com/makehumancommunity/makehuman/${COMMIT}/makehuman/data/`

const shapes = Object.values(FIGURES).flatMap(({ body }) => Object.keys(body))
const files = [
  ...Object.entries(BODY_FILES),
  ...shapes.map((s) => [`targets/${s}.target`, `targets/${s}.target`]),
]
for (const [name = '', source = ''] of files) {
  const path = SOURCE + name
  if (existsSync(path)) continue
  const response = await fetch(ADDRESS + source)
  if (!response.ok) throw new Error(`${source} returned ${response.status}`)
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, Buffer.from(await response.arrayBuffer()))
  log(name)
}
