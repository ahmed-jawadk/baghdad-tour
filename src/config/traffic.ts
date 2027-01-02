/** Who drives through Baghdad besides you, and how. Metres, seconds and radians. No cars and no taxis. */
import type { RoadKind } from '@/shared/tile.ts'

export const VEHICLES = [
  'motorcycle',
  'tuktuk',
  'bicycle',
  'handcart',
  'kia',
  'hiace',
  'bus',
  'doubleDecker',
  'tram',
] as const
export type VehicleKind = (typeof VEHICLES)[number]
/** Everything that is drawn many times: vehicles and traffic lights. */
export type FleetKind = VehicleKind | 'light'

export interface VehicleType {
  readonly length: number
  readonly width: number
  readonly height: number
  /** From the front axle to the rear axle. The model has its middle between them. */
  readonly wheelbase: number
  /** From the front axle to the very front. */
  readonly nose: number
  readonly wheelRadius: number
  /** The speed that a calm driver likes on an empty road. */
  readonly speed: number
  readonly pull: number
  readonly brake: number
  /** How far before a corner it begins to turn. Long vehicles need more room. */
  readonly turn: number
  /** The narrowest street it drives into, from edge to edge. */
  readonly street: number
  /** Slow ones keep to the edge of the street, so that others can pass. */
  readonly slow: boolean
  /** Two wheels lean into a bend. */
  readonly leans: boolean
}

/**
 * Sizes of the tuk-tuk, the minibuses and the buses are those of common models. The tram and the handcart are read from
 * photos. People call all minibuses كيا, but the long white ones are a HiAce. They are longer, so they drive differently.
 */
export const VEHICLE_TYPES: Readonly<Record<VehicleKind, VehicleType>> = {
  motorcycle: {
    ...{ length: 2, width: 0.76, height: 1.6, wheelbase: 1.28, nose: 0.36, wheelRadius: 0.31 },
    ...{ speed: 13, pull: 2.4, brake: 3.2, turn: 3.2, street: 3.2, slow: false, leans: true },
  },
  tuktuk: {
    ...{ length: 2.63, width: 1.3, height: 1.72, wheelbase: 2, nose: 0.32, wheelRadius: 0.2 },
    ...{ speed: 10, pull: 1.5, brake: 2.6, turn: 4, street: 4.4, slow: false, leans: false },
  },
  bicycle: {
    ...{ length: 1.8, width: 0.6, height: 1.68, wheelbase: 1.06, nose: 0.36, wheelRadius: 0.34 },
    ...{ speed: 4.4, pull: 0.8, brake: 2.2, turn: 2.6, street: 3.2, slow: true, leans: true },
  },
  handcart: {
    ...{ length: 2.7, width: 0.95, height: 1.75, wheelbase: 1.5, nose: 0.3, wheelRadius: 0.3 },
    ...{ speed: 1.25, pull: 0.5, brake: 1.4, turn: 2.6, street: 4.4, slow: true, leans: false },
  },
  kia: {
    ...{ length: 4.8, width: 1.81, height: 1.98, wheelbase: 2.58, nose: 0.95, wheelRadius: 0.32 },
    ...{ speed: 14, pull: 1.7, brake: 2.8, turn: 6, street: 7, slow: false, leans: false },
  },
  hiace: {
    ...{ length: 5.38, width: 1.88, height: 2.285, wheelbase: 3.11, nose: 0.94, wheelRadius: 0.34 },
    ...{ speed: 14, pull: 1.6, brake: 2.8, turn: 6.6, street: 7, slow: false, leans: false },
  },
  bus: {
    ...{ length: 11.8, width: 2.55, height: 3.15, wheelbase: 5.9, nose: 2.6, wheelRadius: 0.48 },
    ...{ speed: 12, pull: 1.05, brake: 2, turn: 10, street: 8.4, slow: false, leans: false },
  },
  doubleDecker: {
    ...{ length: 11.6, width: 2.5, height: 4.2, wheelbase: 5.8, nose: 2.5, wheelRadius: 0.48 },
    ...{ speed: 11, pull: 0.95, brake: 1.9, turn: 10, street: 8.4, slow: false, leans: false },
  },
  tram: {
    ...{ length: 8.6, width: 2.2, height: 3.4, wheelbase: 2.6, nose: 3, wheelRadius: 0.36 },
    // The real one can do 20 km/h. Between people it goes slower.
    ...{ speed: 3.4, pull: 0.45, brake: 1, turn: 0, street: 0, slow: false, leans: false },
  },
}

type Shares = Partial<Readonly<Record<VehicleKind, number>>>

/** What drives on which street: how many for every 100 m, how fast (metres per second) and who. */
export interface StreetLife {
  readonly density: number
  readonly speed: number
  readonly shares: Shares
}
export const STREET_LIFE: Partial<Readonly<Record<RoadKind, StreetLife>>> = {
  promenade: { density: 4.2, speed: 3.6, shares: { bicycle: 3, handcart: 1.6 } },
  street: {
    ...{ density: 0.8, speed: 7 },
    shares: { motorcycle: 4, tuktuk: 4, bicycle: 2, handcart: 0.8 },
  },
  tertiary: {
    ...{ density: 2.8, speed: 9.5 },
    shares: { motorcycle: 4, tuktuk: 5, kia: 1.2, hiace: 1.2, bicycle: 1, handcart: 0.6 },
  },
  secondary: {
    ...{ density: 3.6, speed: 11 },
    shares: {
      motorcycle: 3.4,
      tuktuk: 4,
      kia: 2,
      hiace: 2,
      bus: 0.4,
      doubleDecker: 0.3,
      bicycle: 0.6,
      handcart: 0.3,
    },
  },
  primary: {
    ...{ density: 3.6, speed: 12.5 },
    shares: {
      motorcycle: 3.4,
      tuktuk: 3.2,
      kia: 2.5,
      hiace: 2.5,
      bus: 0.55,
      doubleDecker: 0.45,
      bicycle: 0.3,
    },
  },
  trunk: {
    density: 2.3,
    speed: 15,
    shares: { motorcycle: 3, tuktuk: 0.8, kia: 2.5, hiace: 2.5, bus: 0.7, doubleDecker: 0.4 },
  },
  motorway: {
    density: 1.8,
    speed: 19,
    shares: { motorcycle: 2.4, kia: 2.5, hiace: 2.5, bus: 0.8, doubleDecker: 0.2 },
  },
}
/** A small street with shops is this many times busier than one without. */
export const SHOPS_ARE_BUSY = 3

export const TRAFFIC = {
  /** How full all streets are. 1 is busy, as in the first version, and the owner wanted less (2026-12-29). */
  amount: 0.5,
  /** Seconds of one simulation step. Pictures are blended between two steps. */
  step: 1 / 30,
  /** After a pause, such as another browser tab, no more than this many steps at once. */
  mostSteps: 4,
  /** From this height above the street nobody can see a tuk-tuk any more. */
  highest: 1150,
  /** Seconds that a vehicle takes to appear or to disappear, far away from you. */
  appear: 0.7,
  /** Vehicles appear beyond this share of the busy area, unless you have just arrived. */
  appearFrom: 0.55,
  /** No vehicle appears this close to where you stand. */
  keepClear: 16,
  /** Further away than the busy area before one is taken out. */
  leaveAfter: 1.15,
  /** Seconds between two looks at which streets are close. */
  lookAround: 0.5,
} as const

export const DRIVING = {
  /** Sideways pull that is still comfortable in a bend. */
  corner: 2.1,
  /** Metres between two vehicles that stand behind each other, and seconds between two that drive. */
  gap: 1.3,
  headway: 1.1,
  /** They stay further behind you, because the camera is there. */
  behindYou: 5.5,
  /** Metres beside a vehicle that must stay free to pass. */
  beside: 0.35,
  hardest: 7,
  /** Metres per second sideways. */
  sideways: 1.3,
  /** In a bend, they stay this close to their lane, as a share of its radius. Further inside there is no room to turn. */
  asideInBend: 0.4,
  /** Seconds that they think ahead about somebody who drives beside them. */
  foresee: 0.6,
  /** Drivers look this far ahead at least, and at most. */
  look: [9, 48],
  /** Metres between two points of the way ahead that they check. */
  lookStep: 1.6,
  /** Seconds that traffic of a bigger street must be away before somebody turns into it. */
  giveWay: 3.2,
  /** After this many seconds others let a driver in, and after the second number nothing holds them back. */
  patience: [4, 14],
  /** Seconds that a brake light stays on at least, so that it doesn't flicker. */
  brakeLight: 0.6,
  /** Seconds behind you before somebody uses the horn, and between two horns. */
  hornAfter: 2.6,
  hornPause: 7,
} as const

/** Traffic lights. Where they stand is real. How long they are green is ours. */
export const LIGHTS = { green: 13, amber: 3, allRed: 2 } as const

/** Metres between the kerb and the pole of a traffic light. */
export const LIGHT_POLE = { behindKerb: 0.55, radius: 0.12 } as const

export const TRAM = {
  /** Seconds at both ends, where people get on. */
  wait: 14,
  /** Metres between the tram and the end of its rails. */
  end: 3,
} as const
