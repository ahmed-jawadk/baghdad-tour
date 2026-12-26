import { TILES } from '@/config/map.ts'
import { TILE_FORMAT_VERSION, tileKey, type Tile } from '@/shared/tile.ts'
import type { Districts, Fabric, Manifest, StartingPlace } from '@/shared/world.ts'
import type { FabricRequest, FabricResponse } from '@/workers/fabric.worker.ts'
import type { TileRequest, TileResponse } from '@/workers/tile.worker.ts'

const OVERVIEW = 'overview'

export interface CityIndex {
  readonly manifest: Manifest
  readonly districts: Districts
  readonly places: readonly StartingPlace[]
}

/** Loads the city: first the small overview files, then detailed tiles when they are asked for. */
export class CityData {
  readonly tiles = new Map<string, Tile>()
  overview: Tile | null = null
  /** The whole city from very high. Loaded only when somebody zooms out that far. */
  farPicture: ImageBitmap | null = null

  private readonly worker = new Worker(new URL('../../workers/tile.worker.ts', import.meta.url), {
    type: 'module',
  })
  private readonly known = new Set<string>()
  private readonly pending = new Set<string>()
  private readonly failed = new Set<string>()
  private folder = ''
  private fabric: Fabric | null = null
  private farAsked = false
  private farWorker: Worker | null = null
  private readonly root: string
  private readonly onChange: () => void

  constructor(root: string, onChange: () => void) {
    this.root = root
    this.onChange = onChange
    this.worker.addEventListener('message', (event: MessageEvent<TileResponse>) =>
      this.receive(event.data),
    )
  }

  async open(): Promise<CityIndex> {
    const manifest = await this.json<Manifest>(`${this.root}manifest.json`, 'no-cache')
    if (manifest.formatVersion !== TILE_FORMAT_VERSION) {
      throw new Error('The map files do not match this version of the game')
    }
    this.folder = `${this.root}${manifest.build}/`
    this.fabric = manifest.fabric
    for (const run of manifest.tiles) {
      for (let i = 0; i < run.count; i++) this.known.add(tileKey(run.tx + i, run.ty))
    }
    this.request(OVERVIEW, `${this.folder}overview.bin`)
    const [districts, places] = await Promise.all([
      this.json<Districts>(`${this.folder}districts.json`),
      this.json<StartingPlace[]>(`${this.folder}places.json`),
    ])
    return { manifest, districts, places }
  }

  /** Ask for tiles in order of importance. Tiles that are loaded or on their way are skipped. */
  want(keys: readonly string[]): void {
    for (const key of keys) {
      if (this.pending.size >= TILES.loadAtOnce) return
      const tile = this.tiles.get(key)
      if (tile) {
        // Move to the end of the map, so the tiles used longest ago stay at the front.
        this.tiles.delete(key)
        this.tiles.set(key, tile)
      } else if (this.known.has(key) && !this.pending.has(key) && !this.failed.has(key)) {
        this.request(key, `${this.folder}tiles/${key}.bin`)
      }
    }
    for (const key of this.tiles.keys()) {
      if (this.tiles.size <= TILES.keepInMemory) break
      this.tiles.delete(key)
    }
  }

  wantFarPicture(): void {
    if (this.farAsked || !this.fabric) return
    this.farAsked = true
    const worker = new Worker(new URL('../../workers/fabric.worker.ts', import.meta.url), {
      type: 'module',
    })
    this.farWorker = worker
    worker.addEventListener('message', ({ data }: MessageEvent<FabricResponse>) => {
      if ('error' in data) console.error(`The far picture failed: ${data.error}`)
      else this.farPicture = data.picture
      worker.terminate()
      this.onChange()
    })
    const url = new URL(`${this.folder}fabric.bin`, location.href).href
    worker.postMessage({ url, fabric: this.fabric } satisfies FabricRequest)
  }

  has(key: string): boolean {
    return this.known.has(key)
  }

  dispose(): void {
    this.worker.terminate()
    this.farWorker?.terminate()
    this.farPicture?.close()
    this.tiles.clear()
  }

  private request(key: string, url: string): void {
    this.pending.add(key)
    const message: TileRequest = { key, url: new URL(url, location.href).href }
    this.worker.postMessage(message)
  }

  private receive(response: TileResponse): void {
    this.pending.delete(response.key)
    if ('error' in response) {
      this.failed.add(response.key)
      console.error(`Tile ${response.key} failed: ${response.error}`)
    } else {
      if (response.key === OVERVIEW) this.overview = response.tile
      else this.tiles.set(response.key, response.tile)
    }
    this.onChange()
  }

  private async json<T>(url: string, cache: RequestCache = 'default'): Promise<T> {
    const response = await fetch(url, { cache })
    if (!response.ok) throw new Error(`${url} returned ${response.status}`)
    return (await response.json()) as T
  }
}
