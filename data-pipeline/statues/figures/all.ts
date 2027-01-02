import type { Box, Clay } from '../clay.ts'
import { KAHRAMANA_BODY, kahramana } from './kahramana.ts'
import { MUTANABBI_BODY, mutanabbi } from './mutanabbi.ts'
import { BOOK_BODY, mutanabbiBook } from './mutanabbi-book.ts'
import { RUSAFI_BODY, rusafi } from './rusafi.ts'
import { SAVING_BODY, savingCulture } from './saving-culture.ts'
import { SEAL_BODY, seal } from './seal.ts'
import { SHAHRAZAD_BODY, shahrazad } from './shahrazad.ts'
import { SHAHRYAR_BODY, shahryar } from './shahryar.ts'

export interface Figure {
  /** Which shapes of the MakeHuman body it needs, and how much of each. */
  readonly body: Readonly<Record<string, number>>
  readonly sculpt: (cell: number, box?: Box) => Clay
  /** Size of one cube of clay, in the metres of the figure. */
  readonly cell: number
  /** How many times larger the statue is than the figure. */
  readonly scale: number
  /** Triangles of the statue that you stand in front of. */
  readonly triangles: number
}

/** She is 4.25 m high, see docs/research/landmark-models.md, and he is as large as she is. */
const TELLERS = 2.2

export const FIGURES: Readonly<Record<string, Figure>> = {
  shahrazad: {
    body: SHAHRAZAD_BODY,
    sculpt: shahrazad,
    cell: 0.0045,
    scale: TELLERS,
    triangles: 48000,
  },
  shahryar: {
    body: SHAHRYAR_BODY,
    sculpt: shahryar,
    cell: 0.005,
    scale: TELLERS,
    triangles: 52000,
  },
  'saving-culture': {
    body: SAVING_BODY,
    sculpt: savingCulture,
    cell: 0.0135,
    scale: 1,
    triangles: 56000,
  },
  seal: { body: SEAL_BODY, sculpt: seal, cell: 0.014, scale: 1, triangles: 30000 },
  rusafi: { body: RUSAFI_BODY, sculpt: rusafi, cell: 0.0045, scale: 1.9, triangles: 44000 },
  mutanabbi: {
    body: MUTANABBI_BODY,
    sculpt: mutanabbi,
    cell: 0.005,
    scale: 1.75,
    triangles: 50000,
  },
  'mutanabbi-book': {
    body: BOOK_BODY,
    sculpt: mutanabbiBook,
    cell: 0.013,
    scale: 1,
    triangles: 44000,
  },
  kahramana: {
    body: KAHRAMANA_BODY,
    sculpt: kahramana,
    cell: 0.0045,
    scale: 1.88,
    triangles: 50000,
  },
}
