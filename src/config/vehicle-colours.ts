/** Colours of vehicles and clothes. A colour that stands here twice is twice as common. */
import type { FleetKind } from './traffic.ts'

export interface VehicleColours {
  readonly paint: readonly string[]
  readonly second: readonly string[]
  readonly clothes: readonly string[]
}

const SHIRTS = [
  '#d9d4c8',
  '#c7c1b3',
  '#6e7f93',
  '#39485a',
  '#7c3b34',
  '#54614a',
  '#2c2d31',
  '#a98d62',
  '#8f97a0',
  '#b06a4a',
] as const
const NONE = ['#888888'] as const

/**
 * Tuk-tuks in photos of Baghdad are yellow, orange and red. Dark red, green and white minibuses are in the owner's
 * photos of 2027-01-02, and blue and white ones in photos of شارع حيفا. The second colour is their sill.
 */
export const VEHICLE_COLOURS: Readonly<Record<FleetKind, VehicleColours>> = {
  motorcycle: {
    paint: ['#a3171a', '#1a1b1e', '#1d3f7c', '#b9bcbf', '#1f5f4a', '#c2761b'],
    second: NONE,
    clothes: SHIRTS,
  },
  tuktuk: {
    paint: ['#e3a116', '#e3a116', '#e8b325', '#d96a17', '#b3201c', '#b3201c'],
    second: ['#26262b', '#6a3f52', '#4d6a78', '#b9a88a', '#7c8a6a'],
    clothes: SHIRTS,
  },
  bicycle: {
    paint: ['#1f3f6b', '#7d1e1e', '#20211f', '#2f6a55', '#8d9298'],
    second: NONE,
    clothes: SHIRTS,
  },
  handcart: {
    paint: ['#9c2a1d', '#2f5d8a', '#3c6b45', '#8a6a45'],
    second: ['#c4482c', '#3f7ab0', '#4d8a55', '#e0b13a'],
    clothes: SHIRTS,
  },
  kia: {
    paint: ['#7a2230', '#7a2230', '#1d6650', '#1d6650', '#2c4f86', '#e9e7e0', '#e9e7e0'],
    second: ['#aeb4ba', '#a3a9ad', '#aaa9a2'],
    clothes: NONE,
  },
  hiace: { paint: ['#f1f0ec', '#f1f0ec', '#e8e6df'], second: ['#b4b6b6'], clothes: NONE },
  ...{
    bus: { paint: NONE, second: NONE, clothes: NONE },
    doubleDecker: { paint: NONE, second: NONE, clothes: NONE },
    tram: { paint: NONE, second: NONE, clothes: NONE },
    light: { paint: NONE, second: NONE, clothes: NONE },
  },
}
