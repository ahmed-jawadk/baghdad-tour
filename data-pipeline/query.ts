/** Ask the working database a question: npm run data:query -- "SELECT count(*) FROM ways" */
import { FILES } from './config.ts'
import { openDatabase } from './lib/db.ts'

const db = await openDatabase(`${FILES.work}city.duckdb`)
for (const sql of process.argv.slice(2)) {
  for (const row of await db.all(sql))
    console.log(
      Object.values(row)
        .map((v) => (typeof v === 'object' ? JSON.stringify(v) : String(v)))
        .join(' | '),
    )
  console.log('---')
}
db.close()
