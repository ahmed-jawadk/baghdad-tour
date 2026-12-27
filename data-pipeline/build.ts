/**
 * Builds the city. Every step saves its tables, so you can start again from any step:
 *   npm run data:build -- --from buildings
 */
import { existsSync, mkdirSync, rmSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { FILES } from './config.ts'
import { openDatabase, type Database } from './lib/db.ts'
import { log } from './lib/log.ts'
import { areas } from './steps/areas.ts'
import { blocks } from './steps/blocks.ts'
import { buildings } from './steps/buildings.ts'
import { districts } from './steps/districts.ts'
import { extract } from './steps/extract.ts'
import { promenade } from './steps/promenade.ts'
import { roads } from './steps/roads.ts'
import { styles } from './steps/styles.ts'
import { tiles } from './steps/tiles.ts'

const steps: readonly (readonly [string, (db: Database) => Promise<void>])[] = [
  ['extract', extract],
  ['districts', districts],
  ['roads', roads],
  ['areas', areas],
  ['blocks', blocks],
  ['buildings', buildings],
  ['styles', styles],
  ['promenade', promenade],
  ['tiles', tiles],
]

const { values } = parseArgs({ options: { from: { type: 'string', default: 'extract' } } })
const first = steps.findIndex(([name]) => name === values.from)
if (first < 0)
  throw new Error(
    `Unknown step "${values.from}". Use one of: ${steps.map(([name]) => name).join(', ')}`,
  )

const file = `${FILES.work}city.duckdb`
mkdirSync(FILES.work, { recursive: true })
if (first === 0) rmSync(file, { force: true })
else if (!existsSync(file))
  throw new Error('Run the full build once before starting from a later step')

const db = await openDatabase(file)
for (const [name, run] of steps.slice(first)) {
  log(`== ${name}`)
  await run(db)
}
db.close()
log('done')
