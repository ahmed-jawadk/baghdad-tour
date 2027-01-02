import { Vector3 } from 'three/webgpu'
import { CAMERA, HUD_MS, QUALITY, STREET_NAME_BELOW, VIEW, type Quality } from '@/config/city.ts'
import { LANDMARKS } from '@/config/landmarks.ts'
import { CLICK, READY_AROUND } from '@/config/ride.ts'
import { TRAFFIC } from '@/config/traffic.ts'
import { RADIO_STATIONS } from '@/content/radio-stations.ts'
import { EventBus } from '@/engine/core/events.ts'
import { RadioBrowser } from '@/engine/radio/radio-browser.ts'
import { Radio, type RadioAction, type RadioNow } from '@/engine/radio/radio.ts'
import { StreamSpeaker } from '@/engine/radio/speaker.ts'
import { openCity, type CityFiles, type CityIndex } from '@/engine/world/city-index.ts'
import { locate, type Location } from '@/engine/world/locate.ts'
import type { PlaceName } from '@/shared/tile.ts'
import type { StartingPlace } from '@/shared/world.ts'
import type { CityResponse } from '@/workers/city.worker.ts'
import { CityCamera, viewOf, type CityPose } from './city-camera.ts'
import { CityInput } from './city-input.ts'
import { Ride } from '@/engine/ride/ride.ts'
import type { SegmentGrid } from '@/engine/ride/segment-grid.ts'
import { StreetPicker, type Pick } from '@/engine/ride/street-picker.ts'
import { CityTerrain } from '@/engine/ride/terrain.ts'
import type { Controls } from '@/engine/ride/motorcycle.ts'
import { Fleet } from '@/engine/traffic/fleet.ts'
import { TrafficSound } from '@/engine/traffic/traffic-sound.ts'
import { Traffic } from '@/engine/traffic/traffic.ts'
import { FarLayer } from './far-layer.ts'
import { LandmarkLayer } from './landmark-layer.ts'
import { CityLoader } from './loader.ts'
import { Smoothness } from './smoothness.ts'
import { Stage } from './stage.ts'
import { TileLayer } from './tile-layer.ts'

/** What the middle of the screen shows. */
export interface CityHere extends Location {
  readonly street: PlaceName | null
  /** Where the camera looks, in radians clockwise from north. */
  readonly heading: number
  /** Kilometres per hour on the motorcycle, or null while flying. */
  readonly speed: number | null
  /** The famous place that you are close to. */
  readonly landmark: string | null
}

/** Flying over the city, looking for a street to land on, or riding. */
export type CityMode = 'fly' | 'landing' | 'ride'

export interface CityNumbers {
  readonly renderer: 'WebGPU' | 'WebGL 2'
  readonly framesPerSecond: number
  readonly slowestFrame: number
  /** Milliseconds of pure work for the graphics card in one picture, or 0 when it can't tell. */
  readonly graphicsTime: number
  readonly drawCalls: number
  readonly triangles: number
  readonly tiles: number
  readonly vehicles: number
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
  mode: CityMode
  radio: RadioNow
  /** Somebody wants to hear something, or nothing any more. */
  sound: boolean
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
  /** The radio station of the last visit. */
  readonly station: string | null
  /** From 0 to 1, or null for somebody who never changed it. */
  readonly radioVolume: number | null
}

interface Parts {
  readonly files: CityFiles
  readonly stage: Stage
  readonly loader: CityLoader
  readonly near: TileLayer
  readonly far: FarLayer
  readonly landmarks: LandmarkLayer
  readonly terrain: CityTerrain
  readonly picker: StreetPicker
  readonly ride: Ride
  readonly traffic: Traffic
  readonly fleet: Fleet
  readonly others: TrafficSound
  readonly radio: Radio
}

/** Metres around a place that are loaded before the first flight ends. */
const PREPARE = 420
/** From this close, the camera waits above the street until the city around it is there. */
const LANDING_VIEW = { distance: 95, pitch: 0.55 } as const
/** The sun's shadows are sharpest this far in front of the motorcycle, and as detailed as from this distance. */
const RIDE_SHADOWS = { ahead: 16, distance: 45 } as const
/** Metres around an exact starting place where a ride still begins on its own road. */
const EXACT_START = 5
/** Leaving the motorcycle, the camera rises to this height above it. */
const TAKE_OFF = { distance: 210, pitch: 0.6 } as const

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
  private mode: CityMode = 'fly'
  private muted = false
  private loud = 1
  private farStreets: SegmentGrid | null = null
  private readonly stop = new AbortController()
  /** The street that somebody clicked on, until the ride begins there. */
  private chosen: Pick | null = null

  constructor(canvas: HTMLCanvasElement, options: CityOptions) {
    this.canvas = canvas
    this.options = options
    this.quality = QUALITY[options.quality]
    this.smoothness = new Smoothness(this.quality, devicePixelRatio)
    this.input = new CityInput(canvas, {
      drag: (dx, dy) => {
        if (this.mode === 'fly') this.camera.drag(dx, dy)
        else this.parts?.ride.lookAround(dx, dy)
      },
      turn: (right, up) => {
        if (this.mode === 'fly') this.camera.turn(right, up)
        else this.parts?.ride.lookAround(right / CAMERA.turnSpeed, up / CAMERA.turnSpeed)
      },
      zoom: (factor, x, y) => {
        if (this.mode === 'fly') this.camera.zoom(factor, x, y)
      },
      walk: (right, forward, turn, seconds) => {
        if (this.mode !== 'fly') return
        const step = this.camera.pose.distance * CAMERA.walkSpeed * seconds
        this.camera.slide(right * step, forward * step)
        if (turn) this.camera.turn(turn * CAMERA.keyTurnSpeed * seconds, 0)
      },
      touched: () => this.events.emit('touched', true),
      click: (x, y, finger) => {
        const street = this.streetUnder(x, y, finger ? CLICK.reach.touch : CLICK.reach.mouse)
        if (street) this.comeDown(street)
      },
    })
    this.resizer = new ResizeObserver(() => this.resize())
    // A live stream would go on downloading in a hidden tab.
    document.addEventListener('visibilitychange', () => this.allowRadio(), {
      signal: this.stop.signal,
    })
    this.open().catch((error: unknown) =>
      this.events.emit('error', error instanceof Error ? error.message : String(error)),
    )
  }

  /** World position in the middle of the screen, so another view can continue from here. */
  get position(): { x: number; y: number } {
    const { x, y } = this.riding ?? this.camera.pose
    return { x, y }
  }

  /** Kilometres per hour on the motorcycle, and 0 while flying. */
  get speed(): number {
    return this.riding ? (this.parts?.ride.numbers.speed ?? 0) : 0
  }

  flyTo(place: StartingPlace): void {
    if (this.mode !== 'fly') this.leave()
    this.go(viewOf(place.x, place.y, place.heading))
  }

  /** Comes down to the nearest street and gets on the motorcycle. Call it from a click, otherwise there is no sound. */
  ride(): void {
    this.comeDown(null)
  }

  /** Gets off the motorcycle and rises above the city. */
  leave(): void {
    if (!this.parts || this.mode === 'fly') return
    const { ride, stage } = this.parts
    if (ride.active) {
      const eye = stage.camera.position
      const { target, state } = ride
      const [dx, dy, dz] = [target.x - eye.x, target.y - eye.y, target.z - eye.z]
      const flat = Math.hypot(dx, dz)
      const heading = Math.atan2(dx, -dz)
      // Exactly the same picture as a moment ago, but seen by the free camera.
      this.camera.jumpTo({
        ...{ x: target.x, y: -target.z, heading },
        distance: Math.hypot(flat, dy),
        pitch: Math.max(0.05, Math.atan2(-dy, flat)),
      })
      ride.end()
      this.go({ x: state.x, y: state.y, heading, ...TAKE_OFF })
    }
    this.chosen = null
    this.setMode('fly')
    this.resize()
  }

  /** Puts the motorcycle back on the nearest street. */
  rescue(): void {
    this.parts?.ride.rescue()
  }

  /** Hands on the handlebar, from the touch buttons. */
  steer(controls: Controls): void {
    if (this.parts) this.parts.ride.hands = controls
  }

  set mute(on: boolean) {
    this.muted = on
    if (this.parts) this.parts.ride.mute = on
    this.allowRadio()
  }

  /** Of the motorcycle and the street, from 0 to 1. The radio has its own. */
  set volume(share: number) {
    this.loud = share
    if (this.parts) this.parts.ride.volume = share
  }

  /** Every button of the radio. Call it from a click, otherwise there is no sound. */
  useRadio(action: RadioAction): void {
    this.parts?.radio.use(action)
    const volume = action === 'quieter' || action === 'louder'
    if (this.muted && !volume) this.events.emit('sound', true)
  }

  /** From 0 to 1. */
  set radioVolume(share: number) {
    if (this.parts) this.parts.radio.volume = share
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
    this.stop.abort()
    this.input.dispose()
    this.resizer.disconnect()
    this.events.clear()
    if (!this.parts) return
    const { stage, loader, near, far, landmarks, ride, fleet, radio } = this.parts
    void stage.renderer.setAnimationLoop(null)
    radio.dispose()
    ride.dispose()
    loader.dispose()
    near.dispose()
    far.dispose()
    landmarks.dispose()
    fleet.dispose()
    stage.dispose()
  }

  private async open(): Promise<void> {
    const files = await openCity(this.options.worldRoot)
    if (this.disposed) return
    const loader = new CityLoader(this.quality.workers, (response) => this.receive(response))
    loader.request({ kind: 'overview', key: 'overview', url: files.url('overview.bin') })
    const stage = new Stage(this.canvas, files, this.quality, this.options)
    const onChange = (): void => stage.shadows.changed()
    const traffic = new Traffic({
      quality: this.quality,
      signals: () => this.index?.signals ?? [],
      news: {
        horn: (from) => this.parts?.others.horn(from),
        bell: (from) => this.parts?.others.bell(from),
      },
    })
    const fleet = new Fleet({
      parent: stage.scene,
      material: stage.vehicles,
      quality: this.quality,
    })
    const near = new TileLayer({
      parent: stage.scene,
      files,
      loader,
      materials: stage.tileMaterials,
      mask: stage.mask,
      quality: this.quality,
      onChange,
      onTile: (key, tile) => {
        if (tile) traffic.addTile(key, tile.links)
        else traffic.removeTile(key)
      },
    })
    const far = new FarLayer({
      parent: stage.scene,
      files,
      loader,
      material: stage.farMaterial,
      reach: this.quality.far,
      onChange,
    })
    const landmarks = new LandmarkLayer({
      parent: stage.scene,
      sites: () => this.index?.landmarks ?? [],
      loader,
      materials: stage.tileMaterials,
      quality: this.quality,
      onChange,
    })
    const terrain = new CityTerrain(() => [...near.rideData(), ...landmarks.rideData()])
    const ride = new Ride({
      parent: stage.scene,
      terrain,
      meet: (...place) => traffic.touch(...place),
      onLeave: () => this.leave(),
      onRadio: (action) => this.useRadio(action),
      onMute: () => this.events.emit('sound', this.muted),
    })
    ride.mute = this.muted
    ride.volume = this.loud
    const radio = new Radio({
      stations: RADIO_STATIONS,
      directory: new RadioBrowser(),
      speaker: new StreamSpeaker(ride.outlet.context),
      first: this.options.station,
      volume: this.options.radioVolume,
      onChange: (now) => {
        const heard = now.state === 'playing' || now.state === 'tuning'
        ride.hush = heard && now.station.quran === true
        this.events.emit('radio', now)
      },
    })
    const picker = new StreetPicker({
      terrain,
      farStreets: () => this.farStreets,
      isDetailed: (x, y) => near.hasAround(x, y, 0),
      roofAt: (x, y) => Math.max(near.roofAt(x, y), landmarks.roofAt(x, y)),
    })
    this.parts = {
      ...{ files, stage, loader, near, far, landmarks, terrain, picker, ride },
      ...{ traffic, fleet, others: new TrafficSound(ride.outlet), radio },
    }
    const [names] = await Promise.all([files.names(), stage.renderer.init()])
    if (this.disposed) return
    this.index = { manifest: files.manifest, ...names }
    this.begin(this.index)
    this.resizer.observe(this.canvas)
    this.resize()
    this.placeCamera(0)
    this.load()
    const shaders = stage.prepare(ride.model.root)
    await shaders.far
    if (this.disposed) return
    this.events.emit('ready', this.index)
    void shaders.near.then(() => {
      near.start()
      landmarks.start()
    })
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
    const { stage, near, far, landmarks, fleet } = this.parts
    if (response.kind === 'tile') near.receive(response.key, response.tile)
    else if (response.kind === 'landmark') landmarks.receive(response.key, response.landmark)
    else if (response.kind === 'far') far.receive(response.key, response.boxes)
    else if (response.kind === 'fleet') {
      fleet.receive(response.models)
      void stage.prepareHidden(fleet.root).then(() => (fleet.root.visible = true))
    } else if (response.kind === 'cover') stage.addCover(response.cover)
    else if (response.kind === 'overview') {
      stage.addOverview(response.overview)
      this.farStreets = response.streets
    } else if (response.key === 'overview') this.events.emit('error', response.error)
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
    const { stage, near, landmarks, loader, files } = this.parts

    this.input.update(seconds)
    if (this.mode === 'landing') this.land()
    if (this.riding) this.followRide(seconds)
    else {
      this.camera.update(seconds)
      this.placeCamera(seconds)
      const { pose } = this.camera
      stage.shadows.follow(pose.x, -pose.y, pose.distance)
      stage.shadows.followRider(null)
    }
    near.update(stage.camera.position)
    landmarks.update(stage.camera.position)
    this.moveTraffic(seconds)
    this.load()
    stage.render(now / 1000)

    if (!this.arrived && !this.camera.flying && near.complete && landmarks.complete) {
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

  /** The motorcycle while somebody sits on it. */
  private get riding(): Ride['state'] | null {
    const ride = this.parts?.ride
    return ride?.active ? ride.state : null
  }

  private setMode(mode: CityMode): void {
    this.mode = mode
    this.allowRadio()
    this.events.emit('mode', mode)
  }

  /** The radio belongs to the motorcycle: it pauses above the city and goes on with the next ride. */
  private allowRadio(): void {
    if (this.parts)
      this.parts.radio.mayPlay = this.mode === 'ride' && !this.muted && !document.hidden
  }

  /** Begins a ride on the chosen street, or without one on the street that is nearest to the middle of the screen. */
  private comeDown(street: Pick | null): void {
    if (!this.parts || this.mode !== 'fly') return
    const { ride, stage } = this.parts
    this.chosen = street
    this.canvas.style.cursor = ''
    this.setMode('landing')
    ride.wake()
    // During a flight, go down where it would have ended.
    const { x, y } = street ?? this.camera.destination
    const { position: eye } = stage.camera
    const away = Math.hypot(eye.x - x, eye.y, -eye.z - y)
    // From far away the camera first flies there, and the city below loads on the way.
    if (this.camera.flying || away > LANDING_VIEW.distance * 4)
      this.go({ x, y, heading: this.camera.destination.heading, ...LANDING_VIEW })
  }

  /** The street that you see at a pixel, or null. */
  private streetUnder(pixelX: number, pixelY: number, reach: number): Pick | null {
    if (!this.parts || this.mode !== 'fly') return null
    const { stage, picker } = this.parts
    const { clientWidth: width, clientHeight: height } = this.canvas
    const { position, quaternion, fov } = stage.camera
    const tan = Math.tan((fov * Math.PI) / 360)
    const line = new Vector3(
      ((pixelX / width) * 2 - 1) * tan * (width / height),
      (1 - (pixelY / height) * 2) * tan,
      -1,
    )
    line.normalize().applyQuaternion(quaternion)
    return picker.pick(
      {
        eye: { x: position.x, y: -position.z, up: position.y },
        direction: { x: line.x, y: -line.z, up: line.y },
        pixel: (2 * tan) / height,
      },
      reach,
      this.camera.pose.heading,
    )
  }

  /** Looks for a street as soon as the city around the camera is there. */
  private land(): void {
    if (!this.parts) return
    const { near, landmarks, terrain, ride, stage } = this.parts
    if (ride.active) {
      if (ride.landed) this.setMode('ride')
      return
    }
    const { chosen } = this
    const { pose } = this.camera
    const { heading } = pose
    const { x, y } = chosen ?? pose
    const waiting =
      this.camera.flying ||
      !near.hasAround(x, y, READY_AROUND) ||
      !landmarks.hasAround(x, y, READY_AROUND)
    if (waiting) return
    const start = chosen ? null : this.exactStart(x, y)
    const spot =
      (chosen?.exact ? chosen : chosen && terrain.streetAt(chosen, CLICK.farError, heading)) ??
      (start ? terrain.streetAt({ x, y, up: 0 }, EXACT_START, heading) : null) ??
      terrain.nearestRoad(x, y, heading)
    this.chosen = null
    if (spot) {
      const look = new Vector3(pose.x, 0, -pose.y)
      this.parts.traffic.makeRoom(spot.x, spot.y)
      ride.begin(
        spot,
        this.options.calm ? null : { eye: stage.camera.position, look },
        start?.aside ? (start.heading * Math.PI) / 180 : undefined,
      )
      return
    }
    // In the river or in open fields there is no street, so go to the nearest starting place.
    const places = [...(this.index?.places ?? [])]
    const away = (p: StartingPlace): number => Math.hypot(p.x - x, p.y - y)
    const nearest = places.sort((a, b) => away(a) - away(b))[0]
    if (nearest) this.go({ ...viewOf(nearest.x, nearest.y, nearest.heading), ...LANDING_VIEW })
    else this.setMode('fly')
  }

  /** The place from the list where somebody is now, if the ride has to begin right there. */
  private exactStart(x: number, y: number): StartingPlace | undefined {
    const places = this.index?.places ?? []
    return places.find((p) => p.exact && Math.hypot(p.x - x, p.y - y) < EXACT_START)
  }

  private followRide(seconds: number): void {
    if (!this.parts) return
    const { ride, stage } = this.parts
    ride.update(seconds, stage.camera)
    const { x, y, up, heading } = ride.state
    const { ahead, distance } = RIDE_SHADOWS
    stage.shadows.follow(x + Math.sin(heading) * ahead, -(y + Math.cos(heading) * ahead), distance)
    stage.shadows.followRider(this.riderPlace.set(x, up, -y))
  }
  private readonly riderPlace = new Vector3()

  /** Lets everybody drive on, and shows them. */
  private moveTraffic(seconds: number): void {
    if (!this.parts?.fleet.root.visible) return
    const { traffic, fleet, stage, ride, others } = this.parts
    const { position: eye } = stage.camera
    const { pose } = this.camera
    const you = this.riding
    const [x, y] = you ? [ride.ahead.x, ride.ahead.y] : [pose.x, pose.y]
    const distance = you ? RIDE_SHADOWS.distance : pose.distance
    traffic.update(seconds, { x, y, distance, eye: { x: eye.x, y: -eye.z }, you })
    fleet.update(traffic, eye, distance + this.quality.busy * 1.4)
    const { ahead } = RIDE_SHADOWS
    if (you) {
      others.update(traffic, you)
      stage.shadows.followTraffic(
        you.x + Math.sin(you.heading) * ahead * 2,
        -(you.y + Math.cos(you.heading) * ahead * 2),
        distance,
      )
    } else
      stage.shadows.followTraffic(pose.x, -pose.y, distance < TRAFFIC.highest ? distance : null)
  }

  /** Asks for the parts of the city that are missing around the camera. */
  private load(): void {
    if (!this.parts) return
    const { stage, loader, near, far, landmarks, ride, fleet } = this.parts
    const { position: eye } = stage.camera
    const next = ride.active ? ride.ahead : (this.chosen ?? this.camera.destination)
    if (this.camera.flying && !ride.active) near.prepare(next.x, next.y, PREPARE)
    // On a slow device the detailed area can be smaller than what a ride needs.
    else if (this.mode === 'landing' && !ride.active) near.prepare(next.x, next.y, READY_AROUND)
    landmarks.load(eye, LANDMARKS.first)
    if (this.arrived) landmarks.loadFine(eye)
    near.load(eye, next.x, next.y)
    far.load(eye)
    // On the skyline they can wait until the city is there.
    if (near.complete) landmarks.load(eye, this.quality.far)
    if (near.complete && !fleet.ready) loader.request({ kind: 'fleet', key: 'fleet' })
  }

  private placeCamera(seconds: number): void {
    if (!this.parts) return
    const { stage, near, landmarks } = this.parts
    const { x, y, up } = this.camera.eye
    const roof = Math.max(near.roofAt(x, y), landmarks.roofAt(x, y))
    const lowest = Math.max(CAMERA.aboveGround, roof + CAMERA.aboveRoof)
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
    const { near, landmarks, stage, ride, traffic } = this.parts
    const { distance } = this.camera.pose
    const { hover } = this.input
    if (this.mode === 'fly' && hover) {
      const street = this.streetUnder(hover.x, hover.y, CLICK.reach.mouse)
      this.canvas.style.cursor = street ? 'pointer' : ''
    } else this.canvas.style.cursor = ''
    const { x, y, heading } = this.riding ?? this.camera.pose
    this.events.emit('here', {
      ...locate(this.index.districts, x, y),
      street: ride.active || distance < STREET_NAME_BELOW ? near.streetAt(x, y) : null,
      heading,
      speed: ride.active ? ride.numbers.speed : null,
      landmark: ride.active || distance < LANDMARKS.first ? landmarks.at(x, y) : null,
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
      vehicles: traffic.vehicles.length,
      sharpness: this.smoothness.sharpness,
      detail: this.smoothness.detail,
    })
  }
}
