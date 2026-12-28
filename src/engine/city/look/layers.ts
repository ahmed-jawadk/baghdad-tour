import type { Object3D } from 'three/webgpu'

/** Three.js draws an object only for cameras that share a layer with it. The sun is a camera too, one for each shadow ring. */
export const LAYER = {
  /** Visible to people. */
  picture: 0,
  /** Throws a shadow in every ring: buildings and bridges. */
  allShadows: 1,
  /** Only in the ring around you: balconies, water tanks and detailed trees. */
  nearShadow: 2,
  /** Only in the outer rings: simple trees. */
  wideShadow: 3,
  /** Only when you look from high up: the far city. */
  highShadow: 4,
  /** Only in the small shadow picture around the motorcycle. */
  rider: 5,
  /** Only in the shadow picture of the traffic, which is drawn every time, because vehicles move. */
  traffic: 6,
} as const

export function onLayers(object: Object3D, ...layers: number[]): void {
  object.layers.disableAll()
  layers.forEach((layer) => object.layers.enable(layer))
}

/**
 * What lies below the ground is drawn first, then the invisible lids, then everything else.
 * The ground is painted from the lowest layer to the highest: the plain, far parks and roads, detailed tiles.
 */
export const DRAW_ORDER = {
  below: -3,
  openings: -2,
  city: 0,
  plain: 1,
  farGround: 2,
  ground: 3,
} as const
