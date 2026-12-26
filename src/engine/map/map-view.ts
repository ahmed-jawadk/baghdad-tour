import { HUD_INTERVAL_MS, LIGHT, PICK_RADIUS, TILES, ZOOM } from '@/config/map.ts'
import { EventBus } from '@/engine/core/events.ts'
import { CityData } from '@/engine/world/city-data.ts'
import type { CityIndex } from '@/engine/world/city-index.ts'
import { distanceToLine, insideShape } from '@/engine/world/geometry.ts'
import { locate, type Location } from '@/engine/world/locate.ts'
import type { Language } from '@/shared/streets.ts'
import { tileIndex, tileKey, type Building, type RoadPiece, type Tile } from '@/shared/tile.ts'
import { MapCamera } from './camera.ts'
import { MapPainter, type Highlight } from './painter.ts'
import { listenToPointer } from './pointer.ts'

export interface Selection {
  readonly location: Location
  readonly road: RoadPiece | null
  readonly building: Building | null
}

export interface MapEvents {
  ready: CityIndex
  /** The place in the middle of the screen. */
  centre: Location
  select: Selection | null
  error: string
}

/** The 2D city map. It knows nothing about Vue: commands come in through methods and news goes out through events. */
export class MapView {
  readonly events = new EventBus<MapEvents>()
  private readonly camera = new MapCamera()
  private readonly city: CityData
  private readonly painter: MapPainter
  private readonly canvas: HTMLCanvasElement
  private readonly resizer: ResizeObserver
  private readonly stopInput: () => void
  private index: CityIndex | null = null
  private names = true
  private language: Language = 'ar'
  private highlight: Highlight | null = null
  private frame = 0
  private lastReport = 0
  private reportTimer = 0

  constructor(canvas: HTMLCanvasElement, worldRoot: string) {
    const context = canvas.getContext('2d', { alpha: false })
    if (!context) throw new Error('This browser cannot draw the map')
    this.canvas = canvas
    this.painter = new MapPainter(context, this.camera)
    this.city = new CityData(worldRoot, () => this.redraw())
    this.resizer = new ResizeObserver(() => this.resize())
    this.resizer.observe(canvas)
    this.stopInput = listenToPointer(canvas, {
      pan: (dx, dy) => this.move(() => this.camera.pan(dx, dy)),
      zoom: (factor, x, y) => this.move(() => this.camera.zoomAt(factor, x, y)),
      click: (x, y) => this.pick(x, y),
    })
    void document.fonts.ready.then(() => this.redraw())
    this.city.open().then(
      (index) => {
        this.index = index
        this.events.emit('ready', index)
        this.redraw()
      },
      (error: unknown) =>
        this.events.emit('error', error instanceof Error ? error.message : String(error)),
    )
  }

  showNames(visible: boolean): void {
    this.names = visible
    this.redraw()
  }

  setLanguage(language: Language): void {
    this.language = language
    this.redraw()
  }

  zoomBy(steps: number): void {
    this.move(() => this.camera.zoomAt(ZOOM.buttonStep ** steps))
  }

  flyTo(x: number, y: number, zoom: number = ZOOM.start): void {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    this.camera.flyTo({ x, y, zoom }, performance.now(), calm)
    this.redraw()
  }

  /** World position in the middle of the screen, so another view can continue from here. */
  get position(): { x: number; y: number } {
    return { x: this.camera.view.x, y: this.camera.view.y }
  }

  jumpTo(x: number, y: number): void {
    this.camera.flyTo({ x, y, zoom: ZOOM.start }, performance.now(), true)
    this.redraw()
  }

  clearSelection(): void {
    this.highlight = null
    this.events.emit('select', null)
    this.redraw()
  }

  dispose(): void {
    cancelAnimationFrame(this.frame)
    clearTimeout(this.reportTimer)
    this.resizer.disconnect()
    this.stopInput()
    this.painter.dispose()
    this.city.dispose()
    this.events.clear()
  }

  private move(change: () => void): void {
    change()
    this.redraw()
  }

  private resize(): void {
    const { clientWidth, clientHeight } = this.canvas
    this.canvas.width = Math.round(clientWidth * this.pixelRatio)
    this.canvas.height = Math.round(clientHeight * this.pixelRatio)
    this.camera.width = clientWidth
    this.camera.height = clientHeight
    this.redraw()
  }

  /** More than two device pixels per screen pixel costs a lot and is hardly visible. */
  private get pixelRatio(): number {
    return Math.min(2, devicePixelRatio)
  }

  private redraw(): void {
    if (this.frame) return
    this.frame = requestAnimationFrame((now) => {
      this.frame = 0
      const flying = this.camera.update(now)
      const waiting = this.draw()
      if (flying || waiting) this.redraw()
    })
  }

  private draw(): boolean {
    const { tiles, complete } = this.visibleTiles()
    const { farPicture } = this.city
    // Ask a little early, so the picture is ready when the buildings disappear.
    if (this.camera.view.zoom < ZOOM.detail * 1.6) this.city.wantFarPicture()
    const waiting = this.painter.paint(
      {
        tiles,
        complete,
        overview: this.city.overview,
        far:
          farPicture && this.index
            ? { picture: farPicture, layout: this.index.manifest.fabric }
            : null,
        districts: this.index?.districts ?? null,
        places: this.index?.places ?? [],
        names: this.names,
        language: this.language,
        highlight: this.highlight,
      },
      this.pixelRatio,
    )
    this.reportCentre()
    return waiting
  }

  private visibleTiles(): { tiles: Tile[]; complete: boolean } {
    if (this.camera.view.zoom < ZOOM.detail) return { tiles: [], complete: true }
    const { x0, y0, x1, y1 } = this.camera.bounds()
    const { x, y } = this.camera.view
    const keys: { key: string; distance: number }[] = []
    for (let tx = tileIndex(x0); tx <= tileIndex(x1); tx++) {
      for (let ty = tileIndex(y0); ty <= tileIndex(y1); ty++) {
        const key = tileKey(tx, ty)
        if (this.city.has(key))
          keys.push({ key, distance: Math.hypot(tx - tileIndex(x), ty - tileIndex(y)) })
      }
    }
    // The middle of the screen matters most, so it loads first.
    keys.sort((a, b) => a.distance - b.distance)
    this.city.want(keys.slice(0, TILES.keepInMemory).map((k) => k.key))
    const tiles = keys.flatMap(({ key }) => this.city.tiles.get(key) ?? [])
    return { tiles, complete: tiles.length === keys.length }
  }

  private reportCentre(): void {
    clearTimeout(this.reportTimer)
    const send = (): void => {
      if (!this.index) return
      this.lastReport = performance.now()
      this.events.emit(
        'centre',
        locate(this.index.districts, this.camera.view.x, this.camera.view.y),
      )
    }
    const wait = HUD_INTERVAL_MS - (performance.now() - this.lastReport)
    if (wait <= 0) send()
    else this.reportTimer = window.setTimeout(send, wait)
  }

  private pick(screenX: number, screenY: number): void {
    if (!this.index) return
    let [x, y] = this.camera.toWorld(screenX, screenY)
    const place = this.index.places.find((p) => {
      const [px, py] = this.camera.toScreen(p.x, p.y)
      return Math.hypot(px - screenX, py - screenY) < PICK_RADIUS
    })
    if (place) {
      this.flyTo(place.x, place.y)
      ;[x, y] = [place.x, place.y]
    }
    const near = this.visibleTiles().tiles.filter(
      (t) => Math.abs(t.tx - tileIndex(x)) <= 1 && Math.abs(t.ty - tileIndex(y)) <= 1,
    )
    // Roofs lean up the screen, so look for the roof under the finger first and then for the base.
    const buildings = near.flatMap((t) => t.buildings)
    const building =
      buildings.find((b) => insideShape(x, y - b.height * LIGHT.lean, b.rings)) ??
      buildings.find((b) => insideShape(x, y, b.rings)) ??
      null
    let road: RoadPiece | null = null
    let best = Infinity
    for (const candidate of near.flatMap((t) => t.roads.filter((r) => r.level >= 0))) {
      const distance = distanceToLine(x, y, candidate.points) - candidate.width / 2
      if (distance < best && distance < PICK_RADIUS / this.camera.view.zoom) {
        best = distance
        road = candidate
      }
    }
    if (building && best > 0) road = null
    const picked = road ?? building
    this.highlight = picked
      ? {
          points: 'points' in picked ? picked.points : (picked.rings[0] ?? []),
          closed: !('points' in picked),
          height: 'points' in picked ? 0 : picked.height,
        }
      : null
    this.events.emit('select', {
      location: locate(this.index.districts, x, y),
      road,
      building: road ? null : building,
    })
    this.redraw()
  }
}
