/** Downloads and unpacks tiles away from the main thread, so the map never stutters while loading. */
import { decodeTile, type Tile } from '@/shared/tile.ts'
import { download, messageOf } from './unpack.ts'

export interface TileRequest {
  readonly key: string
  readonly url: string
}

export type TileResponse =
  { readonly key: string; readonly tile: Tile } | { readonly key: string; readonly error: string }

async function load({ key, url }: TileRequest): Promise<TileResponse> {
  try {
    return { key, tile: decodeTile(await download(url)) }
  } catch (error) {
    return { key, error: messageOf(error) }
  }
}

self.addEventListener('message', (event: MessageEvent<TileRequest>) => {
  void load(event.data).then((response) => self.postMessage(response))
})
