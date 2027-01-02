import { fileURLToPath } from 'node:url'

const root = new URL('../', import.meta.url)
/** Absolute path with forward slashes, which DuckDB needs on Windows. */
export const path = (relative: string): string =>
  fileURLToPath(new URL(relative, root)).replaceAll('\\', '/')

/** Greater Baghdad in degrees. */
export const BOX = { west: 44.18, south: 33.13, east: 44.62, north: 33.48 } as const

export const OSM_URL = 'https://download.geofabrik.de/asia/iraq-latest.osm.pbf'
export const OVERTURE_RELEASE = '2026-12-16.0'

export const FILES = {
  pbf: path('data/sources/osm/iraq-latest.osm.pbf'),
  detected: path('data/sources/overture/baghdad-buildings.parquet'),
  work: path('data/sources/work/'),
  municipalities: path('data/reference/municipalities.json'),
  startingPlaces: path('data/reference/starting-places.json'),
  areaNames: path('data/reference/area-names.json'),
  buildingHeights: path('data/reference/building-heights.json'),
  cemeteries: path('data/reference/cemeteries.json'),
  compounds: path('data/reference/compounds.json'),
  landmarks: path('data/reference/landmarks.json'),
  localNames: path('data/reference/local-names.json'),
  oldQuarters: path('data/reference/old-quarters.json'),
  parkFences: path('data/reference/park-fences.json'),
  roadFinishes: path('data/reference/road-finishes.json'),
  spokenNames: path('data/reference/spoken-names.json'),
  trees: path('data/reference/trees.json'),
  world: path('public/world/'),
} as const
