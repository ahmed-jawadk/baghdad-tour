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

/** Tuk-tuks in photos of Baghdad are yellow, orange and red. The colours of the Kia are our guess. */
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
    paint: ['#eceae4', '#eceae4', '#e4e0d4', '#d9dad9', '#c9ccce'],
    second: ['#2a7f86', '#2f5fa0', '#a8302a', '#d9d6cd', '#c98a2b'],
    clothes: NONE,
  },
  ...{
    bus: { paint: NONE, second: NONE, clothes: NONE },
    doubleDecker: { paint: NONE, second: NONE, clothes: NONE },
    tram: { paint: NONE, second: NONE, clothes: NONE },
    light: { paint: NONE, second: NONE, clothes: NONE },
  },
}
