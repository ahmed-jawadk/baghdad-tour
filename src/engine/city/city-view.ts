import { CAMERA, HUD_MS, QUALITY, STREET_NAME_BELOW, VIEW, type Quality } from '@/config/city.ts'
import { EventBus } from '@/engine/core/events.ts'
import { openCity, type CityFiles, type CityIndex } from '@/engine/world/city-index.ts'
import { locate, type Location } from '@/engine/world/locate.ts'
import type { PlaceName } from '@/shared/tile.ts'
import type { StartingPlace } from '@/shared/world.ts'
import type { CityResponse } from '@/workers/city.worker.ts'
import { CityCamera, viewOf, type CityPose } from './city-camera.ts'
import { CityInput } from './city-input.ts'
import { FarLayer } from './far-layer.ts'
import { CityLoader } from './loader.ts'
import { Smoothness } from './smoothness.ts'
import { Stage } from './stage.ts'
import { TileLayer } from './tile-layer.ts'

/** What the middle of the screen shows. */
export interface CityHere extends Location {
  readonly street: PlaceName | null
  /** Where the camera looks, in radians clockwise from north. */
  readonly heading: number
}

export interface CityNumbers {
  readonly renderer: 'WebGPU' | 'WebGL 2'
  readonly framesPerSecond: number
  readonly slowestFrame: number
  /** Milliseconds of pure work for the graphics card in one picture, or 0 when it can't tell. */
  readonly graphicsTime: number
  readonly drawCalls: number
  readonly triangles: number
  readonly tiles: number
  readonly sharpness: number
  readonly detail: number
}

export interface CityEvents {
  ready: CityIndex
  here: CityHere
  /** The first complete picture is on screen. */
  arrived: true
  /** Somebody moved the camera by hand. */
  touched: true
  /** Only when asked for with `measure`. */
  numbers: CityNumbers
  error: string
}

export interface CityOptions {
  readonly worldRoot: string
  readonly quality: 'high' | 'low'
  readonly forceWebGL: boolean
  readonly measure: boolean
  /** Without this, the visit starts with a flight to the default place. */
  readonly from: { readonly x: number; readonly y: number } | null
  /** People who asked their device for less movement get no flights. */
  readonly calm: boolean
}

interface Parts {
  readonly files: CityFiles
  readonly stage: Stage
  readonly loader: CityLoader
  readonly near: TileLayer
  readonly far: FarLayer
}

/** Metres around a place that are loaded before the first flight ends. */
const PREPARE = 420

/** Baghdad in 3D. It knows nothing about Vue: commands come in through methods and news goes out through events. */
export class CityView {
  readonly events = new EventBus<CityEvents>()
  private readonly camera = new CityCamera(viewOf(0, 0, 0))
  private readonly input: CityInput
  private readonly resizer: ResizeObserver
  private readonly smoothness: Smoothness
  private readonly quality: Quality
  private readonly canvas: HTMLCanvasElement
  private readonly options: CityOptions
  private parts: Parts | null = null
  private index: CityIndex | null = null
  private disposed = false
  private arrived = false
  private lift = 0
  private last = 0
  private lastHud = 0
  private frames: number[] = []

  constructor(canvas: HTMLCanvasElement, options: CityOptions) {
    this.canvas = canvas
    this.options = options
    this.quality = QUALITY[options.quality]
    this.smoothness = new Smoothness(this.quality, devicePixelRatio)
    this.input = new CityInput(canvas, {
      drag: (dx, dy) => this.camera.drag(dx, dy),
      turn: (right, up) => this.camera.turn(right, up),
      zoom: (factor, x, y) => this.camera.zoom(factor, x, y),
      walk: (right, forward, turn, seconds) => {
        const step = this.camera.pose.distance * CAMERA.walkSpeed * seconds
        this.camera.slide(right * step, forward * step)
        if (turn) this.camera.turn(turn * CAMERA.keyTurnSpeed * seconds, 0)
      },
      touched: () => this.events.emit('touched', true),
    })
    this.resizer = new ResizeObserver(() => this.resize())
    this.open().catch((error: unknown) =>
      this.events.emit('error', error instanceof Error ? error.message : String(error)),
    )
  }

  /** World position in the middle of the screen, so another view can continue from here. */
  get position(): { x: number; y: number } {
    return { x: this.camera.pose.x, y: this.camera.pose.y }
  }

  flyTo(place: StartingPlace): void {
    this.go(viewOf(place.x, place.y, place.heading))
  }

  zoomBy(steps: number): void {
    this.camera.zoom(CAMERA.buttonStep ** -steps)
  }

  faceNorth(): void {
    this.camera.faceNorth()
  }

  /** Used by tests and for pictures: shows one exact view without a flight. */
  show(pose: CityPose): void {
    this.camera.jumpTo(pose)
  }

  dispose(): void {
    this.disposed = true
    this.input.dispose()
    this.resizer.disconnect()
    this.events.clear()
    if (!this.parts) return
    const { stage, loader, near, far } = this.parts
    void stage.renderer.setAnimationLoop(null)
    loader.dispose()
    near.dispose()
    far.dispose()
    stage.dispose()
  }

  private async open(): Promise<void> {
    const files = await openCity(this.options.worldRoot)
    if (this.disposed) return
    const loader = new CityLoader(this.quality.workers, (response) => this.receive(response))
    loader.request({ kind: 'overview', key: 'overview', url: files.url('overview.bin') })
    const stage = new Stage(this.canvas, files, this.quality, this.options)
    const onChange = (): void => stage.shadows.changed()
    const near = new TileLayer({
      parent: stage.scene,
      files,
      loader,
      materials: stage.tileMaterials,
      mask: stage.mask,
      quality: this.quality,
      onChange,
    })
    const far = new FarLayer({
      parent: stage.scene,
      files,
      loader,
      material: stage.farMaterial,
      reach: this.quality.far,
      onChange,
    })
    this.parts = { files, stage, loader, near, far }
    const [names] = await Promise.all([files.names(), stage.renderer.init()])
    if (this.disposed) return
    this.index = { manifest: files.manifest, ...names }
    this.begin(this.index)
    this.resizer.observe(this.canvas)
    this.resize()
    this.placeCamera(0)
    this.load()
    const shaders = stage.prepare()
    await shaders.far
    if (this.disposed) return
    this.events.emit('ready', this.index)
    void shaders.near.then(() => near.start())
    await stage.renderer.setAnimationLoop((now) => this.frame(now))
  }

  private begin({ places }: CityIndex): void {
    const { from, calm } = this.options
    if (from) {
      this.camera.jumpTo(viewOf(from.x, from.y, 0))
      return
    }
    const start = places.find((p) => p.default) ?? places[0]
    if (!start) return
    const view = { x: start.x, y: start.y, ...VIEW.start }
    this.camera.jumpTo(view)
    if (calm) return
    const { distance, pitch, turn, seconds } = VIEW.arrival
    this.camera.jumpTo({ ...view, distance, pitch, heading: view.heading + turn })
    this.camera.flyTo(view, seconds)
  }

  private go(pose: CityPose): void {
    if (this.options.calm) this.camera.jumpTo(pose)
    else this.camera.flyTo(pose, this.flightTime(pose))
  }

  /** Far places take a little longer, but never so long that you wait. */
  private flightTime({ x, y }: CityPose): number {
    const way = Math.hypot(x - this.camera.pose.x, y - this.camera.pose.y)
    return CAMERA.flySeconds + Math.min(2.4, way / 3500)
  }

  private receive(response: CityResponse): void {
    if (!this.parts) return
    const { stage, near, far } = this.parts
    if (response.kind === 'tile') near.receive(response.key, response.tile)
    else if (response.kind === 'far') far.receive(response.key, response.boxes)
    else if (response.kind === 'cover') stage.addCover(response.cover)
    else if (response.kind === 'overview') stage.addOverview(response.overview)
    else if (response.key === 'overview') this.events.emit('error', response.error)
    // Give the worker its next job right away, even while no picture is drawn yet.
    if (this.index) this.load()
  }

  private resize(): void {
    const { clientWidth, clientHeight } = this.canvas
    if (!this.parts || clientWidth === 0 || clientHeight === 0) return
    this.parts.stage.resize(clientWidth, clientHeight, this.smoothness.sharpness)
    this.camera.width = clientWidth
    this.camera.height = clientHeight
    this.camera.angle = (this.parts.stage.camera.fov * Math.PI) / 180
  }

  private frame(now: number): void {
    if (!this.parts) return
    const milliseconds = this.last ? now - this.last : 16
    this.last = now
    // After switching to another browser tab, time must not jump.
    const seconds = Math.min(0.1, milliseconds / 1000)
    const { stage, near, loader, files } = this.parts

    this.input.update(seconds)
    this.camera.update(seconds)
    this.placeCamera(seconds)
    near.update(stage.camera.position)
    this.load()
    const { pose } = this.camera
    stage.shadows.follow(pose.x, -pose.y, pose.distance)
    stage.render(now / 1000)

    if (!this.arrived && !this.camera.flying && near.complete) {
      this.arrived = true
      this.events.emit('arrived', true)
      loader.request({ kind: 'cover', key: 'cover', url: files.url('fabric.bin') })
    }
    if (this.smoothness.measure(milliseconds)) {
      near.detail = this.smoothness.detail
      this.resize()
    }
    this.report(now, milliseconds)
  }

  /** Asks for the parts of the city that are missing around the camera. */
  private load(): void {
    if (!this.parts) return
    const { stage, near, far } = this.parts
    const next = this.camera.destination
    if (this.camera.flying) near.prepare(next.x, next.y, PREPARE)
    near.load(stage.camera.position, next.x, next.y)
    far.load(stage.camera.position)
  }

  private placeCamera(seconds: number): void {
    if (!this.parts) return
    const { stage, near } = this.parts
    const { x, y, up } = this.camera.eye
    const lowest = Math.max(CAMERA.aboveGround, near.roofAt(x, y) + CAMERA.aboveRoof)
    const missing = Math.max(0, lowest - up)
    // Rise quickly over a roof, and come down slowly behind it.
    const speed = missing > this.lift ? 14 : 3
    this.lift += (missing - this.lift) * (1 - Math.exp(-speed * seconds))
    stage.camera.position.set(x, up + this.lift, -y)
    stage.camera.lookAt(this.camera.pose.x, Math.min(2, up * 0.5), -this.camera.pose.y)
    stage.camera.updateMatrixWorld()
  }

  private report(now: number, milliseconds: number): void {
    if (this.options.measure) this.frames.push(milliseconds)
    if (now - this.lastHud < HUD_MS || !this.index || !this.parts) return
    this.lastHud = now
    const { x, y, distance, heading } = this.camera.pose
    const { near, stage } = this.parts
    this.events.emit('here', {
      ...locate(this.index.districts, x, y),
      street: distance < STREET_NAME_BELOW ? near.streetAt(x, y) : null,
      heading,
    })
    if (!this.options.measure || this.frames.length < 30) return
    const { frames } = this
    this.frames = []
    const total = frames.reduce((sum, t) => sum + t, 0)
    const { drawCalls, triangles } = stage.renderer.info.render
    this.events.emit('numbers', {
      renderer: stage.usesWebGPU ? 'WebGPU' : 'WebGL 2',
      framesPerSecond: Math.round((frames.length * 1000) / total),
      slowestFrame: Math.round(Math.max(...frames)),
      graphicsTime: stage.graphicsTime,
      drawCalls,
      triangles,
      tiles: near.count,
      sharpness: this.smoothness.sharpness,
      detail: this.smoothness.detail,
    })
  }
}
