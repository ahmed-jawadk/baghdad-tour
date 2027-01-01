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
import {
  buffersOfLandmark,
  buildLandmark,
  type LandmarkMeshes,
} from '@/engine/city/landmarks/build-landmark.ts'
import { buffersOfFleet, buildFleet, type FleetModels } from '@/engine/traffic/models/all-models.ts'
import type { Statues } from '@/engine/city/landmarks/model.ts'
import { statueFiles } from '@/engine/city/landmarks/statues.ts'
import { decodeFar } from '@/shared/far.ts'
import type { LandmarkSite } from '@/shared/landmarks.ts'
import { decodeStatue, type Skin } from '@/shared/statue.ts'
import { decodeTile } from '@/shared/tile.ts'
import { download, messageOf } from './unpack.ts'

export type CityRequest =
  | {
      readonly kind: 'tile' | 'far' | 'overview' | 'cover'
      readonly key: string
      readonly url: string
    }
  /** The model of a famous place is written in code. Only a few statues come from files. */
  | {
      readonly kind: 'landmark'
      readonly key: string
      readonly site: LandmarkSite
      readonly fine: boolean
    }
  /** All vehicles. They are written in code too. */
  | { readonly kind: 'fleet'; readonly key: string }

export type CityResponse =
  | { readonly kind: 'tile'; readonly key: string; readonly tile: TileMeshes }
  | { readonly kind: 'far'; readonly key: string; readonly boxes: Float32Array<ArrayBuffer> }
  | {
      readonly kind: 'overview'
      readonly key: string
      readonly overview: OverviewMeshes
      readonly streets: SegmentGrid
    }
  | { readonly kind: 'landmark'; readonly key: string; readonly landmark: LandmarkMeshes }
  | { readonly kind: 'fleet'; readonly key: string; readonly models: FleetModels }
  | { readonly kind: 'cover'; readonly key: string; readonly cover: Uint8Array<ArrayBuffer> }
  | { readonly kind: 'error'; readonly key: string; readonly error: string }

/**
 * A bad connection can lose a file. Without the simple statue, the place still needs its walls, because a ride waits
 * for them. Without the fine one, the simple one stays, so that is an ordinary error.
 */
async function statuesOf(place: string, fine: boolean): Promise<Statues> {
  const statues = await Promise.all(
    statueFiles(place, fine).map(async ([name, url]): Promise<[string, Skin][]> => {
      try {
        return [[name, decodeStatue(await download(url).catch(() => download(url)))]]
      } catch (error) {
        if (fine) throw error
        console.error(`The statue ${name} is missing: ${messageOf(error)}`)
        return []
      }
    }),
  )
  return Object.fromEntries(statues.flat())
}

async function answer(request: CityRequest): Promise<[CityResponse, ArrayBuffer[]]> {
  const { kind, key } = request
  try {
    if (request.kind === 'landmark') {
      const { site, fine } = request
      const landmark = buildLandmark(site, fine, await statuesOf(site.id, fine))
      return [{ kind: 'landmark', key, landmark }, buffersOfLandmark(landmark)]
    }
    if (request.kind === 'fleet') {
      const models = buildFleet()
      return [{ kind: 'fleet', key, models }, buffersOfFleet(models)]
    }
    const bytes = await download(request.url)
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
    return [{ kind: 'tile', key, tile }, buffersOfTile(tile)]
  } catch (error) {
    return [{ kind: 'error', key, error: messageOf(error) }, []]
  }
}

self.addEventListener('message', (event: MessageEvent<CityRequest>) => {
  void answer(event.data).then(([response, transfer]) => self.postMessage(response, { transfer }))
})
