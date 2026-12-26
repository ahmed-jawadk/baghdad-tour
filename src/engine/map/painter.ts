import { AREA_COLOURS, COLOURS, LIGHT, PICTURES, ZOOM } from '@/config/map.ts'
import type { Language } from '@/shared/streets.ts'
import type { Coordinates, Tile } from '@/shared/tile.ts'
import type { Districts, Fabric, StartingPlace } from '@/shared/world.ts'
import type { MapCamera } from './camera.ts'
import { buildGround, type GroundShapes, type RoadPath } from './ground-shapes.ts'
import { LabelPainter } from './labels.ts'
import { PictureStore } from './pictures.ts'
import { drawShade, drawStanding } from './standing.ts'
import { makeTexture } from './textures.ts'

export interface Highlight {
  readonly points: Coordinates
  readonly closed: boolean
  /** Height of the roof above the ground, or 0 for a road. */
  readonly height: number
}

export interface Scene {
  /** Sorted from the middle of the screen outwards. */
  readonly tiles: readonly Tile[]
  /** False while some tiles on the screen are still loading. */
  readonly complete: boolean
  readonly overview: Tile | null
  readonly far: { readonly picture: ImageBitmap; readonly layout: Fabric } | null
  readonly districts: Districts | null
  readonly places: readonly StartingPlace[]
  readonly names: boolean
  readonly language: Language
  readonly highlight: Highlight | null
}

const RIVER_BANK = 14
const PAVEMENT = 2.4
const BRIDGE_HEIGHT = 7

/** Draws the city as you see it from the sky, from the ground up: land, water, roads, shadows, bridges, buildings, names. */
export class MapPainter {
  private readonly ground = new WeakMap<Tile, GroundShapes>()
  private readonly pictures = new PictureStore()
  private readonly dust: CanvasPattern | null
  private readonly waves: CanvasPattern | null
  private readonly context: CanvasRenderingContext2D
  private readonly camera: MapCamera

  constructor(context: CanvasRenderingContext2D, camera: MapCamera) {
    this.context = context
    this.camera = camera
    this.dust = makeTexture(context, {
      layers: [
        [6, 5],
        [24, 3],
        [96, 2],
        [256, 2],
      ],
      stretch: 1,
      strength: 0.36,
      metresPerPixel: 0.9,
    })
    this.waves = makeTexture(context, {
      layers: [
        [10, 4],
        [48, 2],
        [160, 2],
      ],
      stretch: 3,
      strength: 0.4,
      metresPerPixel: 0.7,
    })
  }

  /** Returns true when some buildings are still waiting to be painted, so another frame is needed. */
  paint(scene: Scene, pixelRatio: number): boolean {
    const { context, camera } = this
    const { zoom } = camera.view
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
    context.fillStyle = COLOURS.land
    context.fillRect(0, 0, camera.width, camera.height)
    context.imageSmoothingQuality = 'medium'
    const detailed = zoom >= ZOOM.detail
    if (!detailed && scene.far) this.drawFarPicture(scene.far)

    this.useWorldUnits(pixelRatio)
    const overview = scene.overview ? [this.getGround(scene.overview)] : []
    const tiles = detailed ? scene.tiles.map((tile) => this.getGround(tile)) : []
    this.drawAreas(overview, tiles, zoom)
    // The overview roads are rough, so they only fill in for tiles that are still loading.
    const layers = scene.complete && detailed ? tiles : [...overview, ...tiles]
    this.drawRoads(layers, zoom, 'roads')

    let waiting = false
    if (detailed) {
      const scale = zoom * pixelRatio
      const direct = scale > PICTURES.directFrom
      if (!direct) waiting = this.pictures.prepare(scene.tiles, scale)
      // From north to south, so buildings in front cover those behind them.
      const order = [...scene.tiles].sort((a, b) => b.ty - a.ty || a.tx - b.tx)
      if (direct) order.forEach((tile) => drawShade(context, this.pictures.shapesOf(tile, true)))
      else order.forEach((tile) => this.place(tile, 'shade'))
      this.drawRoads(layers, zoom, 'bridges')
      if (direct) order.forEach((tile) => drawStanding(context, this.pictures.shapesOf(tile, true)))
      else order.forEach((tile) => this.place(tile, 'standing'))
    } else this.drawRoads(layers, zoom, 'bridges')
    if (scene.highlight) this.drawHighlight(scene.highlight, zoom)

    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
    this.drawMarkers(scene.places)
    if (scene.names) {
      const labels = new LabelPainter(context, camera, scene.language)
      if (scene.districts) labels.districts(scene.districts)
      if (detailed) {
        labels.streets(scene.tiles)
        labels.landmarks(scene.tiles)
      }
    }
    return waiting
  }

  dispose(): void {
    this.pictures.dispose()
  }

  /** From here, one unit is one metre and y points north. */
  private useWorldUnits(pixelRatio: number): void {
    const { view, width, height } = this.camera
    const scale = view.zoom * pixelRatio
    this.context.setTransform(
      scale,
      0,
      0,
      -scale,
      (width / 2) * pixelRatio - view.x * scale,
      (height / 2) * pixelRatio + view.y * scale,
    )
  }

  private getGround(tile: Tile): GroundShapes {
    let shapes = this.ground.get(tile)
    if (!shapes) {
      shapes = buildGround(tile)
      this.ground.set(tile, shapes)
    }
    return shapes
  }

  private drawFarPicture({ picture, layout }: NonNullable<Scene['far']>): void {
    const [x, y] = this.camera.toScreen(layout.west, layout.north)
    const size = layout.cell * this.camera.view.zoom
    this.context.drawImage(picture, x, y, layout.columns * size, layout.rows * size)
  }

  private drawAreas(
    overview: readonly GroundShapes[],
    tiles: readonly GroundShapes[],
    zoom: number,
  ): void {
    const { context } = this
    const layers = [...overview, ...tiles]
    // Only the overview knows the whole river. Tiles cut it at their borders, which would draw banks across the water.
    context.lineJoin = 'round'
    context.strokeStyle = COLOURS.riverBank
    context.lineWidth = RIVER_BANK
    if (zoom > 0.05) overview.forEach(({ water }) => context.stroke(water))
    for (const { areas } of layers) {
      for (const { path, colour } of areas) {
        context.fillStyle = colour
        context.fill(path, 'evenodd')
      }
    }
    if (zoom >= ZOOM.detail) this.cover(this.dust)
    context.fillStyle = AREA_COLOURS.water
    layers.forEach(({ water }) => context.fill(water, 'evenodd'))
    if (zoom >= ZOOM.detail && this.waves) {
      context.fillStyle = this.waves
      overview.forEach(({ water }) => context.fill(water, 'evenodd'))
    }
  }

  private cover(pattern: CanvasPattern | null): void {
    if (!pattern) return
    const { x0, y0, x1, y1 } = this.camera.bounds()
    this.context.fillStyle = pattern
    this.context.fillRect(x0, y0, x1 - x0, y1 - y0)
  }

  private drawRoads(
    layers: readonly GroundShapes[],
    zoom: number,
    level: 'roads' | 'bridges',
  ): void {
    const { context } = this
    const bridge = level === 'bridges'
    const stroke = (road: RoadPath, extra: number, colour: string): void => {
      context.strokeStyle = colour
      context.lineWidth = Math.max(road.width, road.minimumPixels / zoom) + extra
      context.stroke(road.path)
    }
    context.lineJoin = 'round'
    // Round ends hide the seams between tiles. Bridges end with a clean cut.
    context.lineCap = bridge ? 'butt' : 'round'
    if (zoom >= ZOOM.detail && bridge) {
      context.save()
      context.translate(BRIDGE_HEIGHT * LIGHT.shadowEast, BRIDGE_HEIGHT * LIGHT.shadowNorth)
      layers.forEach((l) => l.bridges.forEach((road) => stroke(road, 1, COLOURS.shadow)))
      context.restore()
    }
    if (zoom >= ZOOM.detail) {
      const edge = bridge ? COLOURS.bridgeEdge : COLOURS.pavement
      for (const layer of layers)
        for (const road of layer[level])
          if (road.pavement) stroke(road, bridge ? 1.4 : PAVEMENT * 2, edge)
    }
    layers.forEach((l) => l[level].forEach((road) => stroke(road, 0, road.colour)))
    if (!bridge && zoom >= ZOOM.detail) {
      context.fillStyle = COLOURS.tunnelMouth
      layers.forEach(({ tunnelMouths }) => context.fill(tunnelMouths))
    }
    if (zoom < 1.4) return
    context.lineCap = 'butt'
    context.strokeStyle = COLOURS.lane
    context.lineWidth = 0.25
    context.setLineDash([3, 4.5])
    layers.forEach((l) => context.stroke(bridge ? l.bridgeLanes : l.lanes))
    context.setLineDash([])
  }

  private place(tile: Tile, part: 'shade' | 'standing'): void {
    const picture = this.pictures.get(tile)
    if (!picture) return
    const { x0, y0, x1, y1 } = picture.bounds
    // The world's y axis points up and a picture's y axis points down, so turn it over.
    this.context.save()
    this.context.scale(1, -1)
    this.context.drawImage(picture[part], x0, -y1, x1 - x0, y1 - y0)
    this.context.restore()
  }

  private drawHighlight({ points, closed, height }: Highlight, zoom: number): void {
    const { context } = this
    context.beginPath()
    for (let i = 0; i + 1 < points.length; i += 2)
      context.lineTo(points[i] ?? 0, (points[i + 1] ?? 0) + height * LIGHT.lean)
    if (closed) context.closePath()
    context.lineCap = 'round'
    context.strokeStyle = COLOURS.selection
    context.lineWidth = 3 / zoom
    context.stroke()
  }

  private drawMarkers(places: readonly StartingPlace[]): void {
    const { context, camera } = this
    for (const place of places) {
      const [x, y] = camera.toScreen(place.x, place.y)
      context.beginPath()
      context.arc(x, y, place.default ? 8 : 5.5, 0, Math.PI * 2)
      context.fillStyle = COLOURS.marker
      context.fill()
      context.lineWidth = 2.5
      context.strokeStyle = COLOURS.text
      context.stroke()
    }
  }
}
