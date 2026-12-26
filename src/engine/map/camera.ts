import { FLY_MS, ZOOM } from '@/config/map.ts'

export interface View {
  readonly x: number
  readonly y: number
  /** Screen pixels per metre. */
  readonly zoom: number
}

export interface Bounds {
  readonly x0: number
  readonly y0: number
  readonly x1: number
  readonly y1: number
}

const clampZoom = (zoom: number): number => Math.min(ZOOM.max, Math.max(ZOOM.min, zoom))
const smooth = (t: number): number => t * t * (3 - 2 * t)

/** The point of the city we look at, and how close. World y points north, screen y points down. */
export class MapCamera {
  view: View = { x: 0, y: 0, zoom: ZOOM.start }
  width = 1
  height = 1
  private flight: { from: View; to: View; start: number } | null = null

  toScreen(x: number, y: number): [number, number] {
    const { view } = this
    return [(x - view.x) * view.zoom + this.width / 2, (view.y - y) * view.zoom + this.height / 2]
  }

  toWorld(screenX: number, screenY: number): [number, number] {
    const { view } = this
    return [
      (screenX - this.width / 2) / view.zoom + view.x,
      view.y - (screenY - this.height / 2) / view.zoom,
    ]
  }

  bounds(): Bounds {
    const [x0, y1] = this.toWorld(0, 0)
    const [x1, y0] = this.toWorld(this.width, this.height)
    return { x0, y0, x1, y1 }
  }

  pan(dx: number, dy: number): void {
    this.flight = null
    const { x, y, zoom } = this.view
    this.view = { x: x - dx / zoom, y: y + dy / zoom, zoom }
  }

  /** Zooms while keeping the point under the cursor in place. */
  zoomAt(factor: number, screenX = this.width / 2, screenY = this.height / 2): void {
    this.flight = null
    const [x, y] = this.toWorld(screenX, screenY)
    const zoom = clampZoom(this.view.zoom * factor)
    this.view = {
      x: x - (screenX - this.width / 2) / zoom,
      y: y + (screenY - this.height / 2) / zoom,
      zoom,
    }
  }

  flyTo(target: View, now: number, instantly: boolean): void {
    const to = { ...target, zoom: clampZoom(target.zoom) }
    if (instantly) {
      this.flight = null
      this.view = to
    } else {
      this.flight = { from: this.view, to, start: now }
    }
  }

  /** Moves a running flight forward. Returns true while it is still flying. */
  update(now: number): boolean {
    if (!this.flight) return false
    const { from, to, start } = this.flight
    const t = Math.min(1, (now - start) / FLY_MS)
    const k = smooth(t)
    this.view = {
      x: from.x + (to.x - from.x) * k,
      y: from.y + (to.y - from.y) * k,
      zoom: Math.exp(Math.log(from.zoom) + (Math.log(to.zoom) - Math.log(from.zoom)) * k),
    }
    if (t === 1) this.flight = null
    return this.flight !== null
  }
}
