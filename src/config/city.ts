import type { AreaKind, RoadKind } from '@/shared/tile.ts'

/** Everything that decides how much the graphics card has to do. */
export interface Quality {
  /** Device pixels per screen pixel: the sharpest we try, and the lowest we accept when it gets slow. */
  readonly sharpest: number
  readonly softest: number
  /** Metres around the point you look at where every building has windows, roof items and trees. */
  readonly near: number
  /** Metres around it where every building is at least a box. */
  readonly far: number
  /** Shadow pictures: how many rings around you, and how many pixels wide each one is. */
  readonly shadowRings: number
  readonly shadowSize: number
  /** Pictures between two shadow drawings while you move. */
  readonly shadowPause: number
  /** Metres from the camera where trees change to a simpler shape, and where small things on roofs disappear. */
  readonly simpleTrees: number
  readonly roofItems: number
  readonly workers: number
  /** Finished tiles handed to the graphics card in one frame. */
  readonly uploadsPerFrame: number
}

export const QUALITY: Readonly<Record<'high' | 'low', Quality>> = {
  high: {
    sharpest: 1.5,
    softest: 0.8,
    near: 1300,
    far: 7000,
    shadowRings: 3,
    shadowSize: 2048,
    shadowPause: 2,
    simpleTrees: 420,
    roofItems: 1100,
    workers: 3,
    uploadsPerFrame: 2,
  },
  low: {
    sharpest: 1.5,
    softest: 0.7,
    near: 750,
    far: 3600,
    shadowRings: 2,
    shadowSize: 1024,
    shadowPause: 7,
    simpleTrees: 180,
    roofItems: 500,
    workers: 2,
    uploadsPerFrame: 1,
  },
}

/**
 * Milliseconds for one frame. The picture gets softer above `slow` and sharper again below `fast`.
 * A screen with 60 pictures per second never goes below 16.7, so `fast` must be a little more than that.
 */
export const FRAME_TIME = { slow: 21, fast: 17.6, step: 0.1, checkEvery: 45 } as const

const degrees = (value: number): number => (value * Math.PI) / 180

export const CAMERA = {
  /** Up and down view angle. A phone held upright needs a wider one to show enough of the street. */
  angle: 48,
  uprightAngle: 64,
  near: 0.6,
  far: 60_000,
  /** Metres between the camera and the point you look at. */
  closest: 14,
  farthest: 9000,
  /** 0 looks along the ground, 90 looks straight down. */
  lowest: degrees(4),
  highest: degrees(89),
  /** The camera never goes lower than a person on a balcony, or closer than this to a roof. */
  aboveGround: 2.2,
  aboveRoof: 3,
  /** How quickly movement follows the hand. Bigger is more direct. */
  follow: 12,
  wheelSpeed: 0.0011,
  turnSpeed: 0.0052,
  /** Keyboard: how much of the current distance you move per second, and radians per second. */
  walkSpeed: 0.75,
  keyTurnSpeed: 1.3,
  buttonStep: 1.7,
  flySeconds: 2.6,
} as const

/** Where a visit begins and how a starting place is shown. Heading is where the camera looks, clockwise from north. */
export const VIEW = {
  /** The first flight comes in over the Tigris. */
  arrival: { distance: 2600, pitch: degrees(30), turn: degrees(-42), seconds: 6 },
  /** The first picture: Tahrir Square with Al-Jumhuriya Bridge and the river behind it. */
  start: { distance: 470, pitch: degrees(25), heading: degrees(308) },
  place: { distance: 330, pitch: degrees(33) },
} as const

/** Late afternoon. The sun stands in the west-south-west. */
export const SUN = {
  /** Degrees clockwise from north, and above the horizon. */
  direction: degrees(247),
  height: degrees(33),
  colour: '#ffdcb4',
  strength: 6.2,
  sky: '#a8c6ee',
  ground: '#b7a58c',
  ambient: 2.1,
} as const

export const SKY = {
  top: '#3f7dbf',
  middle: '#96bbda',
  horizon: '#dfd6c6',
  glow: '#ffd9a0',
  /** Dust makes far things pale. Metres until about two thirds of the colour is gone, close to the ground. */
  clear: 9500,
  /** Metres upwards until the dust is a third as thick. */
  dustHeight: 620,
} as const

/** Heights in metres of the thin layers on the ground. Far enough apart that they never flicker. */
export const LAYERS = {
  /** Everything flat outside the detailed tiles. Those layers are kept apart by drawing order, not by height. */
  far: 0.012,
  areas: 0.025,
  roads: 0.06,
  /** Roads of one class get slightly different heights, so crossings don't flicker. */
  roadStep: 0.004,
  /** The top of a raised pavement: one step up from the street. */
  pavement: 0.17,
  /** Above everything flat: the invisible lid that opens the ground above the river and sunken roads. */
  opening: 0.185,
} as const

export const RIVER = { level: -4.6, bank: 7, narrow: 0.32 } as const
export const PAVEMENT_WIDTH = 2.2

export const GROUND_COLOURS = {
  land: '#a79a85',
  landDry: '#bbae98',
  built: '#aca08e',
  pavement: '#b4ab9d',
  kerb: '#c9c2b4',
  asphalt: '#57534f',
  street: '#6d665e',
  dirt: '#a18e72',
  paving: '#bfae93',
  concrete: '#b8ad9c',
} as const

export const AREA_COLOURS_3D: Readonly<Record<AreaKind, string>> = {
  water: '#6b7d73',
  park: '#6f7d46',
  grove: '#66703e',
  farmland: '#8f8a50',
  plaza: '#c4b59b',
  sport: '#77904a',
}

/** Bigger roads lie on top of smaller ones. */
export const ROAD_RANK: Readonly<Record<RoadKind, number>> = {
  path: 0,
  track: 0,
  service: 1,
  pedestrian: 1,
  street: 2,
  tertiary: 3,
  secondary: 4,
  primary: 5,
  trunk: 6,
  motorway: 7,
}

/** Metres between trees along main streets, the share of those spots that is used, and how many are palms. */
export const STREET_TREES = { spacing: 13, filled: 0.42, palms: 0.45, inYards: 26 } as const

export const HUD_MS = 100
/** Below this distance the street under the middle of the screen is named too. */
export const STREET_NAME_BELOW = 900

/**
 * Sizes on a wall, in metres. The worker places balconies and awnings with them and the shader draws windows with them,
 * so both must use the same numbers.
 */
export const FACADE = {
  floor: 3.4,
  /** Width of one bay: a window with the wall around it, or one shop. */
  bays: { house: 3.6, shop: 4, office: 3, industrial: 6 },
  /** Metres that windows and shop doors lie behind the wall. */
  recess: 0.28,
} as const

/** Low wall around a flat roof. */
export const PARAPET = { height: 0.9, thickness: 0.22 } as const

export const AWNING_COLOURS = [
  '#8c3b2e',
  '#2f6b5f',
  '#3f5f86',
  '#b98b3c',
  '#d9cbb0',
  '#74513a',
] as const
export const TANK_COLOURS = [
  '#ddd8cc',
  '#cfc9bd',
  '#9aa9ad',
  '#b7b3a8',
  '#6f8796',
  '#e4e0d6',
] as const
export const UNIT_COLOUR = '#d6d2c6'
