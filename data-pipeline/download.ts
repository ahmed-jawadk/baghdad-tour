/** Downloads the raw maps. Files that already exist are kept: delete one to get a newer version. */
import { createHash } from 'node:crypto'
import {
  createReadStream,
  createWriteStream,
  existsSync,
  mkdirSync,
  renameSync,
  rmSync,
} from 'node:fs'
import { dirname } from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { BOX, FILES, OSM_URL, OVERTURE_RELEASE } from './config.ts'
import { openDatabase } from './lib/db.ts'
import { log } from './lib/log.ts'

interface StacItem {
  readonly bbox: readonly [number, number, number, number]
  readonly assets: Readonly<
    Record<
      string,
      { readonly href: string; readonly alternate?: { readonly s3?: { readonly href: string } } }
    >
  >
}

async function get(url: string): Promise<Response> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${url} returned ${response.status}`)
  return response
}

/** Streets, names, water and hand-drawn buildings. */
async function downloadOpenStreetMap(): Promise<void> {
  const unfinished = `${FILES.pbf}.part`
  const { body } = await get(OSM_URL)
  if (!body) throw new Error('The map server sent nothing')
  await pipeline(Readable.fromWeb(body), createWriteStream(unfinished))
  const hash = createHash('md5')
  await pipeline(createReadStream(unfinished), hash)
  const expected = (await (await get(`${OSM_URL}.md5`)).text()).split(' ')[0]
  if (hash.digest('hex') !== expected) {
    rmSync(unfinished)
    throw new Error('The OpenStreetMap download is damaged. Please run this again.')
  }
  renameSync(unfinished, FILES.pbf)
}

/** Buildings found by computer in satellite images. An index tells us which few files cover Baghdad. */
async function downloadOverture(): Promise<void> {
  const base = `https://stac.overturemaps.org/${OVERTURE_RELEASE}/buildings/building/`
  const collection = (await (await get(`${base}collection.json`)).json()) as {
    links: { rel: string; href: string }[]
  }
  const urls = collection.links
    .filter((link) => link.rel === 'item')
    .map((link) => new URL(link.href, base).href)
  const files: string[] = []
  for (let i = 0; i < urls.length; i += 40) {
    const items = await Promise.all(
      urls.slice(i, i + 40).map(async (url) => (await (await get(url)).json()) as StacItem),
    )
    for (const { bbox, assets } of items) {
      const [west, south, east, north] = bbox
      if (west > BOX.east || east < BOX.west || south > BOX.north || north < BOX.south) continue
      const links = Object.values(assets).map((asset) => asset.alternate?.s3?.href ?? asset.href)
      const file = links.find((link) => link.includes('.parquet'))
      if (file) files.push(file)
    }
  }
  log(`  ${files.length} of ${urls.length} files cover Baghdad`)
  const db = await openDatabase()
  await db.run("INSTALL httpfs; LOAD httpfs; SET s3_region = 'us-west-2';")
  await db.run(`COPY (
      SELECT id, geometry, names.primary AS name, height, num_floors, subtype, class, sources[1].dataset AS dataset
      FROM read_parquet([${files.map((file) => `'${file}'`).join(', ')}])
      WHERE bbox.xmin < ${BOX.east} AND bbox.xmax > ${BOX.west} AND bbox.ymin < ${BOX.north} AND bbox.ymax > ${BOX.south}
    ) TO '${FILES.detected}' (FORMAT parquet, COMPRESSION zstd)`)
  db.close()
}

for (const [name, file, download] of [
  ['OpenStreetMap', FILES.pbf, downloadOpenStreetMap],
  ['Overture', FILES.detected, downloadOverture],
] as const) {
  if (existsSync(file)) {
    log(`${name}: already here`)
    continue
  }
  mkdirSync(dirname(file), { recursive: true })
  log(`${name}: downloading`)
  await download()
  log(`${name}: done`)
}
