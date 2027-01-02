import { RADIO } from '@/config/radio.ts'

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

/** Reads one text field of every entry in a list from the directory. */
const texts = (list: unknown, field: string): string[] =>
  (Array.isArray(list) ? list : []).flatMap((entry: unknown) => {
    const value = isRecord(entry) ? entry[field] : null
    return typeof value === 'string' && value ? [value] : []
  })

function shuffled<T>(items: readonly T[]): T[] {
  return items
    .map((item) => ({ item, order: Math.random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ item }) => item)
}

async function read(url: string): Promise<unknown> {
  const response = await fetch(url, { signal: AbortSignal.timeout(RADIO.answer * 1000) })
  if (!response.ok) throw new Error(`${response.status} from ${new URL(url).host}`)
  return response.json()
}

/** Where stations send from. The radio only needs this much of the directory. */
export interface StationDirectory {
  /** The address of every station that the directory knows. Fails when no directory answers. */
  addresses(ids: readonly string[]): Promise<ReadonlyMap<string, string>>
  /** Tells the directory that somebody listens, which it asks for. */
  countListener(id: string): void
}

/** The free directory of radio stations at radio-browser.info. Several computers hold the same list. */
export class RadioBrowser implements StationDirectory {
  private servers: readonly string[] | null = null

  async addresses(ids: readonly string[]): Promise<ReadonlyMap<string, string>> {
    const list = await this.ask(`json/stations/byuuid?uuids=${ids.join(',')}`)
    const found = new Map<string, string>()
    for (const entry of Array.isArray(list) ? list : []) {
      const [id] = texts([entry], 'stationuuid')
      const [address] = texts([entry], 'url_resolved')
      // The game runs on a secure page, and browsers refuse to play insecure streams there.
      if (id && address?.startsWith('https:')) found.set(id, address)
    }
    return found
  }

  countListener(id: string): void {
    // Only a courtesy: nobody has to know when it fails.
    this.ask(`json/url/${id}`).catch(() => undefined)
  }

  /** Asks one directory after the other until one answers. */
  private async ask(path: string): Promise<unknown> {
    this.servers ??= await this.findServers()
    for (const server of this.servers) {
      try {
        return await read(`https://${server}/${path}`)
      } catch {
        continue
      }
    }
    this.servers = null
    throw new Error('No radio directory answers')
  }

  private async findServers(): Promise<readonly string[]> {
    const names = await read(RADIO.serverList)
      .then((list) => texts(list, 'name'))
      .catch(() => [])
    return shuffled([...new Set(names.length ? names : RADIO.knownServers)])
  }
}
