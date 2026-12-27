import { COLOURS, MAIN_ROADS, ZOOM } from '@/config/map.ts'
import { formatName, parseStreetCode, type Language } from '@/shared/streets.ts'
import type { Coordinates, PlaceName, Tile } from '@/shared/tile.ts'
import type { Districts } from '@/shared/world.ts'
import type { MapCamera } from './camera.ts'

interface Box {
  readonly x0: number
  readonly y0: number
  readonly x1: number
  readonly y1: number
}

const FONT = '"IBM Plex Sans Arabic", system-ui, sans-serif'

/** Writes names on the map and skips any name that would cover another one. */
export class LabelPainter {
  private readonly taken: Box[] = []
  private readonly context: CanvasRenderingContext2D
  private readonly camera: MapCamera
  private readonly language: Language

  constructor(context: CanvasRenderingContext2D, camera: MapCamera, language: Language) {
    this.context = context
    this.camera = camera
    this.language = language
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.lineJoin = 'round'
    context.strokeStyle = COLOURS.halo
    context.direction = language === 'ar' ? 'rtl' : 'ltr'
  }

  districts(districts: Districts): void {
    const { zoom } = this.camera.view
    if (zoom < ZOOM.neighbourhoodLabels) {
      for (const m of districts.municipalities)
        this.place(m, m.label[0], m.label[1], 17, 600, COLOURS.text)
    }
    if (zoom >= ZOOM.municipalityLabels) {
      for (const a of districts.areaNames) this.place(a, a.x, a.y - 90, 16, 600, COLOURS.areaText)
      for (const n of districts.neighbourhoods)
        this.place(n, n.label[0], n.label[1], 14, 500, COLOURS.areaText)
    }
  }

  /** Parks, water and public buildings, biggest first. A park cut by tile borders still gets one label. */
  landmarks(tiles: readonly Tile[]): void {
    if (this.camera.view.zoom < ZOOM.landmarkLabels) return
    interface Landmark {
      readonly name: PlaceName
      readonly size: number
      readonly x: number
      readonly y: number
      readonly colour: string
    }
    const best = new Map<string, Landmark>()
    const add = (
      name: PlaceName | null,
      outline: Coordinates | undefined,
      colour: string,
    ): void => {
      if (!name || !outline) return
      const xs = outline.filter((_, i) => i % 2 === 0)
      const ys = outline.filter((_, i) => i % 2 === 1)
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
      const size = (x1 - x0) * (y1 - y0)
      const key = name.ar || name.en
      if (size <= (best.get(key)?.size ?? 0)) return
      best.set(key, { name, size, x: (x0 + x1) / 2, y: (y0 + y1) / 2, colour })
    }
    for (const tile of tiles) {
      for (const area of tile.areas) {
        add(area.name, area.rings[0], area.kind === 'water' ? COLOURS.waterText : COLOURS.greenText)
      }
      for (const building of tile.buildings) add(building.name, building.rings[0], COLOURS.text)
    }
    for (const { name, x, y, colour } of [...best.values()].sort((a, b) => b.size - a.size)) {
      this.place(name, x, y, 12, 500, colour)
    }
  }

  /** One label per street and tile, on its longest straight part. */
  streets(tiles: readonly Tile[]): void {
    if (this.camera.view.zoom < ZOOM.mainStreetLabels) return
    interface Best {
      readonly name: PlaceName
      readonly length: number
      readonly x: number
      readonly y: number
      readonly angle: number
      readonly main: boolean
    }
    const found: Best[] = []
    for (const tile of tiles) {
      const longest = new Map<string, Best>()
      for (const road of tile.roads) {
        const main =
          MAIN_ROADS.includes(road.kind) || road.kind === 'pedestrian' || road.kind === 'promenade'
        // Address codes such as 311-10 are too many for a clear view. A click on the street shows them.
        if (!road.name || road.level < 0 || parseStreetCode(road.name)) continue
        if (!main && this.camera.view.zoom < ZOOM.streetLabels) continue
        for (let i = 0; i + 3 < road.points.length; i += 2) {
          const [ax = 0, ay = 0, bx = 0, by = 0] = road.points.slice(i, i + 4)
          const length = Math.hypot(bx - ax, by - ay)
          const key = road.name.ar || road.name.en
          if (length <= (longest.get(key)?.length ?? 0)) continue
          longest.set(key, {
            name: road.name,
            length,
            x: (ax + bx) / 2,
            y: (ay + by) / 2,
            angle: -Math.atan2(by - ay, bx - ax),
            main,
          })
        }
      }
      found.push(...longest.values())
    }
    found.sort((a, b) => Number(b.main) - Number(a.main) || b.length - a.length)
    for (const street of found) {
      // Keep the text upright.
      const angle = Math.abs(street.angle) > Math.PI / 2 ? street.angle + Math.PI : street.angle
      const room = street.length * this.camera.view.zoom * 1.6
      const size = street.main ? 13.5 : 12
      this.place(street.name, street.x, street.y, size, 500, COLOURS.text, angle, room)
    }
  }

  private place(
    name: PlaceName,
    x: number,
    y: number,
    size: number,
    weight: number,
    colour: string,
    angle = 0,
    room = Infinity,
  ): void {
    const [sx, sy] = this.camera.toScreen(x, y)
    if (sx < -80 || sy < -30 || sx > this.camera.width + 80 || sy > this.camera.height + 30) return
    const { context } = this
    const text = formatName(name, this.language)
    context.font = `${weight} ${size}px ${FONT}`
    const width = context.measureText(text).width
    if (width > room) return
    const halfX = (Math.abs(Math.cos(angle)) * width + Math.abs(Math.sin(angle)) * size) / 2 + 4
    const halfY = (Math.abs(Math.sin(angle)) * width + Math.abs(Math.cos(angle)) * size) / 2 + 4
    const box: Box = { x0: sx - halfX, y0: sy - halfY, x1: sx + halfX, y1: sy + halfY }
    if (this.taken.some((t) => t.x0 < box.x1 && t.x1 > box.x0 && t.y0 < box.y1 && t.y1 > box.y0))
      return
    this.taken.push(box)
    context.save()
    context.translate(sx, sy)
    context.rotate(angle)
    context.lineWidth = 3.5
    context.strokeText(text, 0, 0)
    context.fillStyle = colour
    context.fillText(text, 0, 0)
    context.restore()
  }
}
