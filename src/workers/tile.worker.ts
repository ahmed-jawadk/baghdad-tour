/** Downloads and unpacks tiles away from the main thread, so the map never stutters while loading. */
import { decodeTile, type Tile } from '@/shared/tile.ts'

export interface TileRequest {
  readonly key: string
  readonly url: string
}

export type TileResponse =
  { readonly key: string; readonly tile: Tile } | { readonly key: string; readonly error: string }

async function load({ key, url }: TileRequest): Promise<TileResponse> {
  try {
    const response = await fetch(url)
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const unpacked = (await response.blob()).stream().pipeThrough(new DecompressionStream('gzip'))
    const bytes = new Uint8Array(await new Response(unpacked).arrayBuffer())
    return { key, tile: decodeTile(bytes) }
  } catch (error) {
    return { key, error: error instanceof Error ? error.message : String(error) }
  }
}

self.addEventListener('message', (event: MessageEvent<TileRequest>) => {
  void load(event.data).then((response) => self.postMessage(response))
})
