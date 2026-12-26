/** Downloads parts of the city and turns them into finished geometry, so the picture never freezes while you move. */
import {
  buffersOfTile,
  buildFar,
  buildOverview,
  buildTile,
  type OverviewMeshes,
  type TileMeshes,
} from '@/engine/city/build/tile-build.ts'
import { buffersOf } from '@/engine/city/build/mesh-writer.ts'
import { buildFarStreets } from '@/engine/ride/ride-data.ts'
import { buffersOfGrid, type SegmentGrid } from '@/engine/ride/segment-grid.ts'
import { decodeFar } from '@/shared/far.ts'
import { decodeTile } from '@/shared/tile.ts'
import { download, messageOf } from './unpack.ts'

export interface CityRequest {
  readonly kind: 'tile' | 'far' | 'overview' | 'cover'
  readonly key: string
  readonly url: string
}

export type CityResponse =
  | { readonly kind: 'tile'; readonly key: string; readonly tile: TileMeshes }
  | { readonly kind: 'far'; readonly key: string; readonly boxes: Float32Array<ArrayBuffer> }
  | {
      readonly kind: 'overview'
      readonly key: string
      readonly overview: OverviewMeshes
      readonly streets: SegmentGrid
    }
  | { readonly kind: 'cover'; readonly key: string; readonly cover: Uint8Array<ArrayBuffer> }
  | { readonly kind: 'error'; readonly key: string; readonly error: string }

async function answer({ kind, key, url }: CityRequest): Promise<[CityResponse, ArrayBuffer[]]> {
  try {
    const bytes = await download(url)
    if (kind === 'cover') return [{ kind, key, cover: bytes }, [bytes.buffer]]
    if (kind === 'far') {
      const boxes = buildFar(decodeFar(bytes))
      return [{ kind, key, boxes }, [boxes.buffer]]
    }
    if (kind === 'overview') {
      const tile = decodeTile(bytes)
      const overview = buildOverview(tile)
      const streets = buildFarStreets(tile)
      const { surface, banks, openings } = overview.water
      return [
        { kind, key, overview, streets },
        [
          ...[overview.ground, surface, banks, openings].flatMap(buffersOf),
          ...buffersOfGrid(streets),
        ],
      ]
    }
    const tile = buildTile(decodeTile(bytes))
    return [{ kind, key, tile }, buffersOfTile(tile)]
  } catch (error) {
    return [{ kind: 'error', key, error: messageOf(error) }, []]
  }
}

self.addEventListener('message', (event: MessageEvent<CityRequest>) => {
  void answer(event.data).then(([response, transfer]) => self.postMessage(response, { transfer }))
})
