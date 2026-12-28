import {
  type DirectionalLight,
  Object3D,
  ShadowBaseNode,
  Vector2,
  Vector3,
  type DirectionalLightShadow,
  type NodeBuilder,
} from 'three/webgpu'
import {
  float,
  Fn,
  If,
  mix,
  positionWorld,
  renderGroup,
  shadow,
  smoothstep,
  uniform,
} from 'three/tsl'
import type { Quality } from '@/config/city.ts'
import { LAYER } from './layers.ts'
import type { Float } from './parts.ts'
import { standsStill } from './still.ts'
import { SUN_DIRECTION } from './sky.ts'

/** Every ring reaches this many times further than the one inside it. */
const GROWTH = 3.6
/** The first ring reaches this far for every metre between the camera and the point it looks at. */
const REACH = 0.85
const SMALLEST = 45
/** Tall buildings throw shadows into a ring from outside it. */
const TALLEST = 130
/** A ring is drawn a bit larger than it is used, so it can stay still while you move a little. */
const MARGIN = 1.14

/** Close to the ground, shadows further away than this are too small to see. */
const WIDEST = 1400
/** In a wider ring, one shadow pixel is larger than the shadow of a branch, so trees are left out. */
const TREES_UNTIL = 800
/** From this distance on you look at the far city, and one wide ring is enough. */
const HIGH_UP = 1100
/** How far the edge of a shadow is blurred, in pixels of its picture. Without it, thin shadows get saw teeth. */
const SOFTNESS = 2.4
/** The motorcycle has a small shadow picture of its own, because it is the only thing that always moves. */
const RIDER = { size: 512, reach: 1.5, away: 14, longest: 5 } as const
/** Vehicles move too. Their picture covers the streets around you, and from above a bit more. */
const TRAFFIC = { away: 90, highest: 6, share: 0.55, widest: 280 } as const
/** Ring sizes change in steps of this much. Otherwise every small zoom would draw all shadows again. */
const SIZE_STEP = 1.3

/** Radius of a ring in metres, or 0 when this ring is not needed. */
function sizedRadius(ring: number, distance: number): number {
  const inner = Math.max(SMALLEST, distance * REACH)
  if (ring > 0 && (distance > HIGH_UP || inner * GROWTH ** (ring - 1) >= WIDEST)) return 0
  const wanted = ring > 0 ? Math.min(WIDEST, inner * GROWTH ** ring) : inner
  return SIZE_STEP ** Math.ceil(Math.log(wanted) / Math.log(SIZE_STEP))
}

/** `still` is for a ring that only shows things which never move. */
const createRing = (sun: DirectionalLight, index: number, size: number, still = true) => {
  const own = sun.shadow.clone()
  own.mapSize.set(size, size)
  own.autoUpdate = false
  own.radius = SOFTNESS
  own.bias = -0.0004
  own.normalBias = 0.12 * GROWTH ** index
  const caster = new ShadowCaster(own) as unknown as DirectionalLight
  const node = shadow(caster, own)
  if (still) standsStill(node.getShadowMaterial())
  return {
    caster,
    node: node as unknown as Float,
    /** Where the ring was drawn the last time. */
    middle: uniform(new Vector2(Infinity, Infinity)).setGroup(renderGroup),
    radius: uniform(0).setGroup(renderGroup),
  }
}
type Ring = ReturnType<typeof createRing>

/** The part of a light that a shadow needs. It gives no light of its own. */
class ShadowCaster extends Object3D {
  readonly target = new Object3D()
  castShadow = true
  shadow: DirectionalLightShadow
  constructor(from: DirectionalLightShadow) {
    super()
    this.shadow = from
  }
}

/**
 * Sun shadows in rings around the point you look at: sharp close by and softer further away.
 *
 * A shadow picture is the city seen from the sun. The city stands still, so a ring is only drawn again when you have
 * moved far enough or new tiles have arrived, and never two rings in one picture.
 */
export class ShadowRings extends ShadowBaseNode {
  private readonly rings: readonly Ring[]
  private readonly rider: Ring
  private readonly traffic: Ring
  private readonly waiting = new Set<number>()
  private pause = 0
  private readonly quality: Quality

  constructor(sun: DirectionalLight, quality: Quality) {
    super(sun)
    this.quality = quality
    this.rings = Array.from({ length: quality.shadowRings }, (_, i) =>
      createRing(sun, i, quality.shadowSize),
    )
    this.rider = createRing(sun, 0, RIDER.size)
    this.rider.caster.shadow.bias = -0.0008
    this.rider.caster.shadow.normalBias = 0.008
    this.traffic = createRing(sun, 0, quality.shadowSize, false)
    this.traffic.caster.shadow.bias = -0.0006
    this.traffic.caster.shadow.normalBias = 0.04
  }

  /** The placeholder lights must be part of the scene, otherwise their position is ignored. */
  addTo(parent: Object3D): void {
    for (const { caster } of [...this.rings, this.rider, this.traffic])
      parent.add(caster, caster.target)
  }

  /** Call this when buildings appear or disappear. */
  changed(): void {
    this.rings.forEach((_, i) => this.waiting.add(i))
  }

  /** Follows the view. x and z are the point you look at, and distance is how far away the camera is. */
  follow(x: number, z: number, distance: number): void {
    this.rings.forEach(({ middle, radius }, i) => {
      const wanted = sizedRadius(i, distance)
      const moved = Math.hypot(middle.value.x - x, middle.value.y - z)
      if (wanted === 0) {
        radius.value = 0
        this.waiting.delete(i)
      } else if (wanted !== radius.value || moved > wanted * (MARGIN - 1)) this.waiting.add(i)
    })
    const next = Math.min(...this.waiting)
    if (this.pause-- > 0 || !Number.isFinite(next)) return
    this.pause = this.quality.shadowPause
    this.waiting.delete(next)
    const ring = this.rings[next] as Ring
    const { layers } = ring.caster.shadow.camera
    layers.set(LAYER.allShadows)
    const radius = sizedRadius(next, distance)
    if (next === 0) layers.enable(LAYER.nearShadow)
    else if (radius < TREES_UNTIL) layers.enable(LAYER.wideShadow)
    if (distance > HIGH_UP) layers.enable(LAYER.highShadow)
    this.draw(ring, x, z, radius)
  }

  /** Draws the shadow of the motorcycle at this place, or stops drawing it. */
  followRider(place: Vector3 | null): void {
    const { caster, middle, radius } = this.rider
    radius.value = place ? RIDER.longest : 0
    if (!place) return
    const { camera } = caster.shadow
    camera.layers.set(LAYER.rider)
    if (camera.far !== RIDER.away * 2) {
      camera.left = camera.bottom = -RIDER.reach
      camera.right = camera.top = RIDER.reach
      camera.near = 1
      camera.far = RIDER.away * 2
      camera.updateProjectionMatrix()
    }
    // Aim at the middle of the rider, not at the wheels.
    caster.target.position.set(place.x, place.y + 0.85, place.z)
    caster.position.copy(caster.target.position).addScaledVector(SUN_DIRECTION, RIDER.away)
    caster.updateMatrixWorld()
    caster.target.updateMatrixWorld()
    caster.shadow.needsUpdate = true
    middle.value.set(place.x, place.z)
  }

  /** Draws the shadows of all vehicles around a point. `distance` is how far away the camera is, or null for none. */
  followTraffic(x: number, z: number, distance: number | null): void {
    const { caster, middle, radius } = this.traffic
    if (distance === null) {
      radius.value = 0
      return
    }
    const wide = Math.max(
      this.quality.vehicleShadows,
      Math.min(TRAFFIC.widest, distance * TRAFFIC.share),
    )
    const { camera } = caster.shadow
    if (Math.abs(camera.right - wide) > wide * 0.05) {
      camera.layers.set(LAYER.traffic)
      const flat = wide * SUN_DIRECTION.y + TRAFFIC.highest
      camera.left = -wide
      camera.right = wide
      camera.top = flat
      camera.bottom = -flat
      camera.near = 1
      camera.far = (wide + TRAFFIC.away) * 2
      camera.updateProjectionMatrix()
    }
    // In whole pixels of the picture, so that the edge of a shadow doesn't tremble while you move.
    const pixel = (camera.right * 2) / this.quality.shadowSize
    const [sx, sz] = [Math.round(x / pixel) * pixel, Math.round(z / pixel) * pixel]
    caster.target.position.set(sx, 0, sz)
    caster.position
      .copy(caster.target.position)
      .addScaledVector(SUN_DIRECTION, camera.right + TRAFFIC.away)
    caster.updateMatrixWorld()
    caster.target.updateMatrixWorld()
    caster.shadow.needsUpdate = true
    middle.value.set(sx, sz)
    radius.value = camera.right * 0.96
  }

  private draw({ caster, middle, radius: used }: Ring, x: number, z: number, radius: number): void {
    const { camera } = caster.shadow
    const drawn = radius * MARGIN
    // Seen from a low sun, a circle on the ground is flat, so the picture needs less height than width.
    const flat = drawn * SUN_DIRECTION.y + TALLEST * Math.sqrt(1 - SUN_DIRECTION.y ** 2) * 0.5
    camera.left = -drawn
    camera.right = drawn
    camera.top = flat
    camera.bottom = -flat
    const back = drawn + TALLEST / SUN_DIRECTION.y + 60
    camera.near = 1
    camera.far = back * 2
    camera.updateProjectionMatrix()
    caster.target.position.set(x, 0, z)
    caster.position.set(x, 0, z).addScaledVector(SUN_DIRECTION, back)
    caster.updateMatrixWorld()
    caster.target.updateMatrixWorld()
    caster.shadow.needsUpdate = true
    middle.value.set(x, z)
    used.value = radius
  }

  override setup(builder: NodeBuilder): Float {
    return Fn(() => {
      this.setupShadowPosition(builder)
      const light = float(1).toVar()
      // From the largest ring to the smallest, so the sharpest one wins.
      for (const { middle, radius, node } of [...this.rings].reverse()) {
        const away = positionWorld.xz.distance(middle)
        If(away.lessThan(radius), () => {
          // Fade out at the edge into whatever the next ring says, or into full sunlight.
          light.assign(mix(node, light, smoothstep(radius.mul(0.86), radius, away)))
        })
      }
      const { middle, radius, node } = this.rider
      If(positionWorld.xz.distance(middle).lessThan(radius), () => {
        light.mulAssign(node)
      })
      const { traffic } = this
      const away = positionWorld.xz.distance(traffic.middle)
      If(away.lessThan(traffic.radius), () => {
        light.mulAssign(
          mix(traffic.node, float(1), smoothstep(traffic.radius.mul(0.8), traffic.radius, away)),
        )
      })
      return light
    })()
  }

  override dispose(): void {
    for (const { caster, node } of [...this.rings, this.rider, this.traffic]) {
      caster.removeFromParent()
      caster.target.removeFromParent()
      node.dispose()
    }
    super.dispose()
  }
}
