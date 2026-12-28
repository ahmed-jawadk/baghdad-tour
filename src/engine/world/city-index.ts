import { TILE_FORMAT_VERSION, tileKey } from '@/shared/tile.ts'
import type { LandmarkSite } from '@/shared/landmarks.ts'
import type { Districts, Manifest, StartingPlace, TrafficSignal } from '@/shared/world.ts'

export interface CityIndex {
  readonly manifest: Manifest
  readonly districts: Districts
  readonly places: readonly StartingPlace[]
  readonly landmarks: readonly LandmarkSite[]
  readonly signals: readonly TrafficSignal[]
}

/** Knows which files the city has and where they are. */
export interface CityFiles {
  readonly manifest: Manifest
  /** Names of all tiles that exist, such as `-3_12`. */
  readonly tiles: ReadonlySet<string>
  readonly chunks: ReadonlySet<string>
  /** Full address of a file inside the folder of this build. Workers need it, because they have no page address. */
  url(name: string): string
  names(): Promise<Omit<CityIndex, 'manifest'>>
}

async function json<T>(url: string, cache: RequestCache = 'default'): Promise<T> {
  const response = await fetch(url, { cache })
  if (!response.ok) throw new Error(`${url} returned ${response.status}`)
  return (await response.json()) as T
}

const keysOf = <T>(runs: readonly T[], keys: (run: T) => string[]): ReadonlySet<string> =>
  new Set(runs.flatMap(keys))

export async function openCity(root: string): Promise<CityFiles> {
  const manifest = await json<Manifest>(`${root}manifest.json`, 'no-cache')
  if (manifest.formatVersion !== TILE_FORMAT_VERSION)
    throw new Error('The map files do not match this version of the game')
  const url = (name: string): string =>
    new URL(`${root}${manifest.build}/${name}`, location.href).href
  return {
    manifest,
    tiles: keysOf(manifest.tiles, ({ tx, ty, count }) =>
      Array.from({ length: count }, (_, i) => tileKey(tx + i, ty)),
    ),
    chunks: keysOf(manifest.far, ({ cx, cy, count }) =>
      Array.from({ length: count }, (_, i) => tileKey(cx + i, cy)),
    ),
    url,
    names: async () => {
      const [districts, places, landmarks, signals] = await Promise.all([
        json<Districts>(url('districts.json')),
        json<StartingPlace[]>(url('places.json')),
        json<LandmarkSite[]>(url('landmarks.json')),
        json<TrafficSignal[]>(url('signals.json')),
      ])
      return { districts, places, landmarks, signals }
    },
  }
}
