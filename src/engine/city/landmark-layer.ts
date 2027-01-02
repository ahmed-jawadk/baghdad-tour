import { Mesh, Sphere, Vector3, type Material, type Object3D } from 'three/webgpu'
import type { Quality } from '@/config/city.ts'
import { LANDMARKS } from '@/config/landmarks.ts'
import type { RideData } from '@/engine/ride/ride-data.ts'
import { nearestLandmark } from '@/engine/world/nearest-landmark.ts'
import { reachOf, type LandmarkSite } from '@/shared/landmarks.ts'
import { roofAt } from './build/footprints.ts'
import type { MeshData } from './build/mesh-writer.ts'
import type { LandmarkMeshes } from './landmarks/build-landmark.ts'
import { MuralWalls } from './landmarks/murals.ts'
import type { CityLoader } from './loader.ts'
import { DRAW_ORDER, LAYER, onLayers } from './look/layers.ts'
import { boxGeometry, freeMesh, meshGeometry } from './shapes.ts'

const KEY = 'landmark '
const FINE_KEY = 'fine landmark '

interface LandmarkMaterials {
  readonly facade: Material
  readonly boxes: Material
  readonly lattice: Material
}

interface LoadedLandmark {
  readonly data: LandmarkMeshes
  readonly main: Mesh
  near: Mesh | null
  readonly far: Mesh | null
  readonly signs: Mesh | null
  readonly lattice: Mesh | null
  murals: MuralWalls | null
  /** True once the fine sculptures are there too. */
  fine: boolean
}

/** The famous places. They are part of the skyline, so they stay on screen when the houses around them are only boxes. */
export class LandmarkLayer {
  private readonly loaded = new Map<string, LoadedLandmark>()
  private readonly arrived: { id: string; data: LandmarkMeshes; fine: boolean }[] = []
  private ready = false
  private missing = Infinity

  private readonly parent: Object3D
  private readonly sites: () => readonly LandmarkSite[]
  private readonly loader: CityLoader
  private readonly materials: LandmarkMaterials
  private readonly quality: Quality
  private readonly onChange: () => void

  constructor(options: {
    parent: Object3D
    /** The list arrives a moment later than the layer. */
    sites: () => readonly LandmarkSite[]
    loader: CityLoader
    materials: LandmarkMaterials
    quality: Quality
    onChange: () => void
  }) {
    this.parent = options.parent
    this.sites = options.sites
    this.loader = options.loader
    this.materials = options.materials
    this.quality = options.quality
    this.onChange = options.onChange
  }

  /** True when every famous place close to the camera is on screen. */
  get complete(): boolean {
    return this.missing === 0
  }

  start(): void {
    this.ready = true
  }

  receive(key: string, data: LandmarkMeshes): void {
    const fine = key.startsWith(FINE_KEY)
    this.arrived.push({ id: key.slice((fine ? FINE_KEY : KEY).length), data, fine })
  }

  /** Asks for places within `reach` metres of the camera, the nearest first. */
  load(eye: Vector3, reach: number): void {
    const wanted = this.sites()
      .map((site) => ({ site, distance: distanceTo(site, eye, reachOf(site)) }))
      .filter(({ site, distance }) => distance < reach && !this.loaded.has(site.id))
      .sort((a, b) => a.distance - b.distance)
    this.missing = wanted.filter(({ distance }) => distance < LANDMARKS.first).length
    const waiting = new Set(this.arrived.map(({ id }) => id))
    for (const { site } of wanted)
      if (!waiting.has(site.id))
        if (!this.loader.request({ kind: 'landmark', key: KEY + site.id, site, fine: false }))
          return
  }

  update(eye: Vector3): void {
    if (this.ready)
      for (const { id, data, fine } of this.arrived.splice(0, 1))
        if (fine) this.refine(id, data)
        else this.show(id, data)
    for (const [id, place] of this.loaded) {
      const { data, near, far, signs, fine } = place
      const distance = distanceTo(data, eye, data.reach)
      if (distance > this.quality.far + LANDMARKS.keepExtra) {
        this.hide(id, place)
        continue
      }
      const close = distance < this.quality.fineLandmarks
      if (near) near.visible = close
      if (signs) signs.visible = close
      if (distance < this.quality.fineLandmarks * LANDMARKS.prepare && data.murals.length > 0)
        place.murals ??= new MuralWalls(this.parent, data, this.onChange)
      if (!far) continue
      // Next to the fine version, the simple one only throws the shadow far away.
      if (close && fine) onLayers(far, LAYER.wideShadow)
      else onLayers(far, LAYER.picture, LAYER.nearShadow, LAYER.wideShadow)
    }
  }

  /** Asks for the fine sculptures of places that you are about to reach. */
  loadFine(eye: Vector3): void {
    for (const site of this.sites()) {
      const place = this.loaded.get(site.id)
      if (!place?.far || place.fine) continue
      if (distanceTo(site, eye) < this.quality.fineLandmarks * LANDMARKS.prepare)
        this.loader.request({ kind: 'landmark', key: FINE_KEY + site.id, site, fine: true })
    }
  }

  /** The walls of all places on screen, for the motorcycle. */
  *rideData(): Iterable<RideData> {
    for (const { data } of this.loaded.values()) yield data.ride
  }

  hasAround(x: number, y: number, radius: number): boolean {
    return this.sites().every(
      (site) =>
        Math.hypot(site.x - x, site.y - y) - reachOf(site) > radius || this.loaded.has(site.id),
    )
  }

  roofAt(x: number, y: number): number {
    let highest = 0
    for (const { data } of this.loaded.values())
      if (Math.hypot(data.x - x, data.y - y) < LANDMARKS.widest)
        highest = Math.max(highest, roofAt(data.footprints, x, y))
    return highest
  }

  /** The famous place that you stand in front of, or null. */
  at(x: number, y: number): string | null {
    return nearestLandmark(this.sites(), x, y, LANDMARKS.greet)
  }

  dispose(): void {
    for (const [id, place] of this.loaded) this.hide(id, place)
    this.arrived.length = 0
  }

  private show(id: string, data: LandmarkMeshes): void {
    if (this.loaded.has(id)) return
    const main = this.add(data, data.main, LAYER.allShadows)
    this.loaded.set(id, {
      ...{ data, main, murals: null, fine: false },
      near: data.near && this.add(data, data.near, LAYER.nearShadow),
      far: data.far && this.add(data, data.far, LAYER.nearShadow),
      signs: data.signs.length > 0 ? this.addSigns(data) : null,
      lattice: data.lattice && this.addLattice(data, data.lattice),
    })
    this.onChange()
  }

  /** Exchanges the small parts of a place for the ones with its fine sculptures. */
  private refine(id: string, data: LandmarkMeshes): void {
    const place = this.loaded.get(id)
    if (!place) return
    if (place.near) freeMesh(place.near)
    place.near = data.near && this.add(data, data.near, LAYER.nearShadow)
    place.fine = true
    this.onChange()
  }

  private add({ x, y }: LandmarkMeshes, mesh: MeshData, ...layers: number[]): Mesh {
    const object = new Mesh(meshGeometry(mesh, null), this.materials.facade)
    object.position.set(x, 0, -y)
    object.updateMatrixWorld()
    object.matrixAutoUpdate = false
    // The piers of a bridge and the landings stand in the river, which lies below the ground.
    object.renderOrder = DRAW_ORDER.below
    object.castShadow = true
    object.receiveShadow = true
    onLayers(object, LAYER.picture, ...layers)
    this.parent.add(object)
    return object
  }

  /** Its thin bars throw no shadow. The rails above and below them do. */
  private addLattice(place: LandmarkMeshes, mesh: MeshData): Mesh {
    const object = this.add(place, mesh, LAYER.picture)
    object.material = this.materials.lattice
    object.renderOrder = 0
    object.castShadow = false
    return object
  }

  private addSigns({ x, y, signs }: LandmarkMeshes): Mesh {
    const ball = new Sphere(new Vector3(0, 0, 0), LANDMARKS.widest)
    const object = new Mesh(boxGeometry(signs, ball), this.materials.boxes)
    object.position.set(x, 0, -y)
    object.updateMatrixWorld()
    object.matrixAutoUpdate = false
    object.receiveShadow = true
    this.parent.add(object)
    return object
  }

  private hide(id: string, { main, near, far, signs, lattice, murals }: LoadedLandmark): void {
    murals?.dispose()
    for (const mesh of [main, near, far, signs, lattice]) if (mesh) freeMesh(mesh)
    this.loaded.delete(id)
    this.onChange()
  }
}

/** Metres from the camera to a place. `reach` is how far a long one comes closer than its middle. */
const distanceTo = (
  { x, y }: { readonly x: number; readonly y: number },
  eye: Vector3,
  reach = 0,
): number => Math.hypot(Math.max(0, Math.hypot(x - eye.x, y + eye.z) - reach), eye.y)
