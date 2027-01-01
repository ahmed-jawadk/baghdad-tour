import { Mesh, type BufferGeometry, type Material, type Object3D, type Vector3 } from 'three/webgpu'
import type { Quality } from '@/config/city.ts'
import { distanceToLine } from '@/engine/world/geometry.ts'
import type { CityFiles } from '@/engine/world/city-index.ts'
import { TILE_SIZE, tileIndex, tileKey, type PlaceName } from '@/shared/tile.ts'
import { roofAt } from './build/footprints.ts'
import type { TileMeshes } from './build/tile-build.ts'
import { leafTree, palmTree } from './build/tree-shapes.ts'
import type { RideData } from '@/engine/ride/ride-data.ts'
import type { CityLoader } from './loader.ts'
import { DRAW_ORDER, LAYER, onLayers } from './look/layers.ts'
import type { TileMask } from './look/tile-mask.ts'
import { ballAround, boxGeometry, freeMesh, meshGeometry, treeGeometry } from './shapes.ts'

export interface TileMaterials {
  readonly facade: Material
  readonly ground: Material
  readonly boxes: Material
  readonly railings: Material
  /** Only on the famous bridges. */
  readonly lattice: Material
  readonly trees: Material
  readonly opening: Material
}

/** Metres a tile may be further away than needed before it is removed. Without this, it would load and unload in turns. */
const KEEP_EXTRA = 260
const TALLEST = 120

interface LoadedTile {
  readonly data: TileMeshes
  readonly meshes: readonly Mesh[]
  readonly small: readonly Mesh[]
  /** Signs across the wall, brackets and other parts that only matter close to the camera. */
  readonly fine: readonly Mesh[]
  /** The same trees twice, detailed and simple. Only one of each pair is visible. */
  readonly trees: readonly { readonly near: Mesh; readonly far: Mesh }[]
}

const SHAPES = {
  leaf: { near: leafTree(64, 0.44), far: leafTree(12, 0.9) },
  palm: { near: palmTree(30, 6), far: palmTree(13, 3) },
} as const

/** The detailed city around the camera. */
export class TileLayer {
  private readonly tiles = new Map<string, LoadedTile>()
  private readonly arrived: { key: string; tile: TileMeshes }[] = []
  /** From 1 down to about a half: a smaller detailed area for slower devices. */
  detail = 1
  private missing = Infinity
  /** Tiles wait until the graphics card knows how to draw them. */
  private ready = false

  private readonly parent: Object3D
  private readonly files: CityFiles
  private readonly loader: CityLoader
  private readonly materials: TileMaterials
  private readonly mask: TileMask
  private readonly quality: Quality
  private readonly onChange: () => void
  private readonly onTile: (key: string, tile: TileMeshes | null) => void

  constructor(options: {
    parent: Object3D
    files: CityFiles
    loader: CityLoader
    materials: TileMaterials
    mask: TileMask
    quality: Quality
    onChange: () => void
    /** A tile is on screen now, or gone when it is null. */
    onTile: (key: string, tile: TileMeshes | null) => void
  }) {
    this.parent = options.parent
    this.files = options.files
    this.loader = options.loader
    this.materials = options.materials
    this.mask = options.mask
    this.quality = options.quality
    this.onChange = options.onChange
    this.onTile = options.onTile
  }

  /** True when every tile that should be visible now is on screen. */
  get complete(): boolean {
    return this.missing === 0
  }

  get count(): number {
    return this.tiles.size
  }

  start(): void {
    this.ready = true
  }

  receive(key: string, tile: TileMeshes): void {
    this.arrived.push({ key, tile })
  }

  /** Shows tiles that have arrived, removes those that are too far away and simplifies small things. */
  update(eye: Vector3): void {
    const uploads = this.ready ? this.quality.uploadsPerFrame : 0
    for (const { key, tile } of this.arrived.splice(0, uploads)) this.show(key, tile)
    for (const [key, tile] of this.tiles) {
      const distance = this.distanceTo(tile.data.tx, tile.data.ty, eye)
      if (distance > this.quality.near * this.detail + KEEP_EXTRA) this.hide(key, tile)
      else {
        for (const mesh of tile.small)
          mesh.visible = distance < this.quality.roofItems * this.detail
        for (const mesh of tile.fine) mesh.visible = distance < this.quality.fineParts * this.detail
        for (const { near, far } of tile.trees) {
          near.visible = distance < this.quality.simpleTrees * this.detail
          if (near.visible) onLayers(far, LAYER.wideShadow)
          else onLayers(far, LAYER.picture, LAYER.nearShadow, LAYER.wideShadow)
        }
      }
    }
  }

  /** Streets and walls of all tiles on screen. */
  *rideData(): Iterable<RideData> {
    for (const { data } of this.tiles.values()) yield data.ride
  }

  /** True when everything within `radius` metres of a place is there. */
  hasAround(x: number, y: number, radius: number): boolean {
    for (let tx = tileIndex(x - radius); tx <= tileIndex(x + radius); tx++)
      for (let ty = tileIndex(y - radius); ty <= tileIndex(y + radius); ty++) {
        const key = tileKey(tx, ty)
        if (this.files.tiles.has(key) && !this.tiles.has(key)) return false
      }
    return true
  }

  /** The highest roof at a world position, or 0 on a street. */
  roofAt(x: number, y: number): number {
    let highest = 0
    // A building belongs to the tile of its middle, so it can reach into the next one.
    for (const { data } of this.around(x, y))
      highest = Math.max(highest, roofAt(data.footprints, x, y))
    return highest
  }

  /** The named street at a world position. */
  streetAt(x: number, y: number): PlaceName | null {
    let [best, name]: [number, PlaceName | null] = [14, null]
    for (const { data } of this.around(x, y)) {
      for (const street of data.streets) {
        const distance = distanceToLine(x, y, street.points) - street.width / 2
        if (distance < best) [best, name] = [distance, street.name]
      }
    }
    return name
  }

  dispose(): void {
    for (const [key, tile] of this.tiles) this.hide(key, tile)
    this.arrived.length = 0
  }

  private around(x: number, y: number): LoadedTile[] {
    const [tx, ty] = [tileIndex(x), tileIndex(y)]
    return [-1, 0, 1].flatMap((dx) =>
      [-1, 0, 1].flatMap((dy) => this.tiles.get(tileKey(tx + dx, ty + dy)) ?? []),
    )
  }

  /** Metres from the camera to the nearest corner of a tile. */
  private distanceTo(tx: number, ty: number, eye: Vector3): number {
    const beyond = (value: number, low: number): number =>
      Math.max(low - value, 0, value - low - TILE_SIZE)
    return Math.hypot(beyond(eye.x, tx * TILE_SIZE), beyond(-eye.z, ty * TILE_SIZE), eye.y)
  }

  /** `eye` is the camera, and x and y are the world position that matters most: where it looks or where it is flying to. */
  load(eye: Vector3, x: number, y: number): void {
    const nearby = this.quality.near * this.detail
    const reach = Math.ceil(nearby / TILE_SIZE)
    const [cx, cy] = [tileIndex(eye.x), tileIndex(-eye.z)]
    const wanted: { key: string; order: number }[] = []
    for (let tx = cx - reach; tx <= cx + reach; tx++) {
      for (let ty = cy - reach; ty <= cy + reach; ty++) {
        const key = tileKey(tx, ty)
        if (this.tiles.has(key) || !this.files.tiles.has(key)) continue
        const distance = this.distanceTo(tx, ty, eye)
        if (distance > nearby) continue
        const middle = Math.hypot((tx + 0.5) * TILE_SIZE - x, (ty + 0.5) * TILE_SIZE - y)
        wanted.push({ key, order: distance * 0.4 + middle })
      }
    }
    this.missing = wanted.length
    this.request(wanted)
  }

  /** Loads the surroundings of a place before the camera gets there. */
  prepare(x: number, y: number, radius: number): void {
    const wanted: { key: string; order: number }[] = []
    for (let tx = tileIndex(x - radius); tx <= tileIndex(x + radius); tx++) {
      for (let ty = tileIndex(y - radius); ty <= tileIndex(y + radius); ty++) {
        const key = tileKey(tx, ty)
        if (this.tiles.has(key) || !this.files.tiles.has(key)) continue
        const order = Math.hypot((tx + 0.5) * TILE_SIZE - x, (ty + 0.5) * TILE_SIZE - y)
        wanted.push({ key, order })
      }
    }
    this.request(wanted)
  }

  private request(wanted: { key: string; order: number }[]): void {
    wanted.sort((a, b) => a.order - b.order)
    const waiting = new Set(this.arrived.map(({ key }) => key))
    for (const { key } of wanted) {
      if (waiting.has(key)) continue
      if (!this.loader.request({ kind: 'tile', key, url: this.files.url(`tiles/${key}.bin`) }))
        return
    }
  }

  private show(key: string, data: TileMeshes): void {
    if (this.tiles.has(key)) return
    const ball = ballAround(TILE_SIZE, TALLEST)
    const { facade, ground, boxes, railings, trees, opening } = this.materials
    const meshes: Mesh[] = []
    const add = (
      geometry: BufferGeometry,
      material: Material,
      {
        order = DRAW_ORDER.city,
        casts = LAYER.allShadows,
      }: { order?: number; casts?: number | null } = {},
    ): Mesh => {
      const mesh = new Mesh(geometry, material)
      mesh.position.set(data.tx * TILE_SIZE, 0, -data.ty * TILE_SIZE)
      mesh.updateMatrixWorld()
      mesh.matrixAutoUpdate = false
      mesh.castShadow = casts !== null
      onLayers(mesh, LAYER.picture, ...(casts === null ? [] : [casts]))
      mesh.receiveShadow = true
      mesh.renderOrder = order
      this.parent.add(mesh)
      meshes.push(mesh)
      return mesh
    }
    // Buildings and bridges can reach far outside their tile, so their real size is measured.
    if (data.buildings) add(meshGeometry(data.buildings, null), facade)
    if (data.ground)
      add(meshGeometry(data.ground, null), ground, { order: DRAW_ORDER.ground, casts: null })
    if (data.sunken) {
      const below = { order: DRAW_ORDER.below }
      add(meshGeometry(data.sunken.floor, null), ground, { ...below, casts: null })
      add(meshGeometry(data.sunken.walls, null), facade, below)
      add(meshGeometry(data.sunken.openings, null), opening, {
        order: DRAW_ORDER.openings,
        casts: null,
      })
    }
    if (data.piers.length > 0)
      add(boxGeometry(data.piers, ball), boxes, { order: DRAW_ORDER.below })
    const close = { casts: LAYER.nearShadow }
    const kit = (list: TileMeshes['boxes'], material: Material): Mesh[] =>
      list.length > 0 ? [add(boxGeometry(list, ball), material, close)] : []
    const small = kit(data.boxes, boxes)
    const fine = [
      ...kit(data.fine, boxes),
      ...kit(data.railings, railings),
      ...(data.props ? [add(meshGeometry(data.props, null), facade, close)] : []),
    ]
    const planted = [
      [SHAPES.leaf, data.trees],
      [SHAPES.palm, data.palms],
    ] as const
    this.tiles.set(key, {
      data,
      meshes,
      small,
      fine,
      trees: planted
        .filter(([, places]) => places.length > 0)
        .map(([shape, places]) => ({
          near: add(treeGeometry(shape.near, places, ball), trees, close),
          far: add(treeGeometry(shape.far, places, ball), trees, { casts: LAYER.wideShadow }),
        })),
    })
    this.mask.set(data.tx, data.ty, true)
    this.onTile(key, data)
    this.onChange()
  }

  private hide(key: string, { data, meshes }: LoadedTile): void {
    meshes.forEach(freeMesh)
    this.tiles.delete(key)
    this.mask.set(data.tx, data.ty, false)
    this.onTile(key, null)
    this.onChange()
  }
}
