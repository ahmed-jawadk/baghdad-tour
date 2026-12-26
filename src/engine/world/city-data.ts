import { TILES } from '@/config/map.ts'
import type { Tile } from '@/shared/tile.ts'
import type { FabricRequest, FabricResponse } from '@/workers/fabric.worker.ts'
import type { TileRequest, TileResponse } from '@/workers/tile.worker.ts'
import { openCity, type CityFiles, type CityIndex } from './city-index.ts'

const OVERVIEW = 'overview'

/** Loads the city: first the small overview files, then detailed tiles when they are asked for. */
export class CityData {
  readonly tiles = new Map<string, Tile>()
  overview: Tile | null = null
  /** The whole city from very high. Loaded only when somebody zooms out that far. */
  farPicture: ImageBitmap | null = null

  private readonly worker = new Worker(new URL('../../workers/tile.worker.ts', import.meta.url), {
    type: 'module',
  })
  private readonly pending = new Set<string>()
  private readonly failed = new Set<string>()
  private files: CityFiles | null = null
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
    const files = await openCity(this.root)
    this.files = files
    this.request(OVERVIEW, files.url('overview.bin'))
    return { manifest: files.manifest, ...(await files.names()) }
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
      } else if (this.files?.tiles.has(key) && !this.pending.has(key) && !this.failed.has(key)) {
        this.request(key, this.files.url(`tiles/${key}.bin`))
      }
    }
    for (const key of this.tiles.keys()) {
      if (this.tiles.size <= TILES.keepInMemory) break
      this.tiles.delete(key)
    }
  }

  wantFarPicture(): void {
    if (this.farAsked || !this.files) return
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
    const { fabric } = this.files.manifest
    worker.postMessage({ url: this.files.url('fabric.bin'), fabric } satisfies FabricRequest)
  }

  has(key: string): boolean {
    return this.files?.tiles.has(key) ?? false
  }

  dispose(): void {
    this.worker.terminate()
    this.farWorker?.terminate()
    this.farPicture?.close()
    this.tiles.clear()
  }

  private request(key: string, url: string): void {
    this.pending.add(key)
    this.worker.postMessage({ key, url } satisfies TileRequest)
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
}
