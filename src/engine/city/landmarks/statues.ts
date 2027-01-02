/**
 * Statues that are too fine to be made while you ride. `npm run statues` sculpts them once and saves them as files,
 * see data-pipeline/statues. Every statue has a second, simple version for people who are far away.
 */
import kahramana from '@/assets/statues/kahramana.bin?url'
import kahramanaFar from '@/assets/statues/kahramana-far.bin?url'
import mutanabbi from '@/assets/statues/mutanabbi.bin?url'
import mutanabbiFar from '@/assets/statues/mutanabbi-far.bin?url'
import mutanabbiBook from '@/assets/statues/mutanabbi-book.bin?url'
import mutanabbiBookFar from '@/assets/statues/mutanabbi-book-far.bin?url'
import rusafi from '@/assets/statues/rusafi.bin?url'
import rusafiFar from '@/assets/statues/rusafi-far.bin?url'
import savingCulture from '@/assets/statues/saving-culture.bin?url'
import savingCultureFar from '@/assets/statues/saving-culture-far.bin?url'
import seal from '@/assets/statues/seal.bin?url'
import sealFar from '@/assets/statues/seal-far.bin?url'
import shahrazad from '@/assets/statues/shahrazad.bin?url'
import shahrazadFar from '@/assets/statues/shahrazad-far.bin?url'
import shahryar from '@/assets/statues/shahryar.bin?url'
import shahryarFar from '@/assets/statues/shahryar-far.bin?url'

/** For every famous place: the names of its statues, and where their files are. */
const FILES: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  kahramana: { kahramana, 'kahramana-far': kahramanaFar },
  mutanabbi: {
    ...{ mutanabbi, 'mutanabbi-far': mutanabbiFar },
    ...{ 'mutanabbi-book': mutanabbiBook, 'mutanabbi-book-far': mutanabbiBookFar },
  },
  rusafi: { rusafi, 'rusafi-far': rusafiFar },
  'saving-culture': {
    ...{ man: savingCulture, 'man-far': savingCultureFar },
    ...{ seal, 'seal-far': sealFar },
  },
  shahrazad: {
    ...{ shahrazad, 'shahrazad-far': shahrazadFar },
    ...{ shahryar, 'shahryar-far': shahryarFar },
  },
}

/** The large files are only needed for the fine version. */
export const statueFiles = (place: string, fine: boolean): [name: string, url: string][] =>
  Object.entries(FILES[place] ?? {}).filter(([name]) => fine || name.endsWith('-far'))
