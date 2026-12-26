import type { AreaKind, BuildingKind, RoadKind } from '@/shared/tile.ts'

/** Zoom is measured in screen pixels per metre. */
export const ZOOM = {
  min: 0.012,
  max: 12,
  start: 1.9,
  /** From here on, every building is drawn. Below it, one small picture shows the whole city. */
  detail: 0.32,
  /** Below this, only the 15 municipalities have a name. */
  municipalityLabels: 0.2,
  neighbourhoodLabels: 0.9,
  mainStreetLabels: 1.2,
  streetLabels: 2.6,
  landmarkLabels: 1.6,
  wheelSpeed: 0.0016,
  buttonStep: 1.6,
} as const

export const TILES = { keepInMemory: 420, loadAtOnce: 12 } as const
export const HUD_INTERVAL_MS = 100
export const FLY_MS = 900
/** How far from a road, in pixels, a click still counts. */
export const PICK_RADIUS = 14

/** Buildings of a tile are painted once into a picture, and the picture is reused while you move. */
export const PICTURES = {
  /** Sharpness steps, in picture pixels per metre. */
  levels: [0.5, 1, 2, 4],
  /** Closer than this, buildings are drawn directly, because the pictures would become huge. */
  directFrom: 5.5,
  /** Windows, water tanks and palm leaves appear from this sharpness on. */
  fineFrom: 1.6,
  budgetMs: 6,
  maxPixels: 36_000_000,
} as const

/** We look from high above, slightly from the south, so south walls are visible. Late sun from the south-west. */
export const LIGHT = {
  /** Metres a roof moves up the screen for every metre of height. */
  lean: 0.5,
  shadowEast: 0.62,
  shadowNorth: 0.3,
  /** Direction towards the sun, length 1. */
  sunEast: -0.6,
  sunNorth: -0.8,
  /** Buildings from this height on are painted one by one, so they cover the lower ones behind them. */
  tall: 14,
} as const

/** Roof, wall, asphalt and tree colours start from a photo taken above Tahrir Square. See CREDITS.md. */
export const COLOURS = {
  land: '#b5a68e',
  pavement: '#c3b6a0',
  asphalt: '#5f5954',
  street: '#7a7168',
  dirt: '#a08f76',
  paving: '#bfae93',
  lane: 'rgba(240, 232, 214, 0.55)',
  riverBank: '#94886a',
  shadow: 'rgba(38, 28, 24, 0.46)',
  tunnelMouth: '#2a2522',
  bridgeEdge: '#d3c7b1',
  window: 'rgba(52, 46, 44, 0.72)',
  roofEdge: 'rgba(255, 249, 236, 0.5)',
  waterTanks: ['#e9e4da', '#d9d4ca', '#8fa3ad', '#a8523f'],
  roofRoom: '#cdbba2',
  text: '#ffffff',
  halo: 'rgba(38, 30, 22, 0.78)',
  areaText: '#ffe9bd',
  greenText: '#e2f0c0',
  waterText: '#d6ecf0',
  marker: '#1f7378',
  selection: '#ffd257',
} as const

export const AREA_COLOURS: Readonly<Record<AreaKind, string>> = {
  water: '#6f7f74',
  park: '#7e8555',
  grove: '#69703f',
  farmland: '#97905f',
  plaza: '#c6b89f',
  sport: '#7c9150',
}

export const ROOF_COLOURS: readonly string[] = [
  '#d8c7b5',
  '#c8b8a4',
  '#d3bfa9',
  '#c8c0b4',
  '#e3d8ca',
  '#b9a994',
  '#e0ceb7',
  '#ad9e8d',
  '#c3b0a0',
]
export const ROOF_BY_KIND: Readonly<Partial<Record<BuildingKind, readonly string[]>>> = {
  industrial: ['#a69685', '#9e8e7d', '#b4aca2', '#c9c4bc'],
  worship: ['#e6dcc8', '#dccfb8'],
}
export const WALL_COLOURS: readonly string[] = ['#d6bd94', '#e0d0b4', '#c9b8a2', '#ccab79']

/** Shade of trees from dark to sunny. */
export const TREES = {
  colours: ['#3c4426', '#525c33', '#6e7844'],
  palm: ['#4a5230', '#767f4c'],
  height: 7,
  /** Metres between trees, how many of those spots are used, and how many trees are palms. */
  park: { spacing: 8.5, filled: 0.6, palms: 0.35 },
  grove: { spacing: 7.5, filled: 0.85, palms: 0.8 },
} as const

export const MAIN_ROADS: readonly RoadKind[] = ['trunk', 'primary', 'secondary']
export const DIRT_ROADS: readonly RoadKind[] = ['path', 'track']
