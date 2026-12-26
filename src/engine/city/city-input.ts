import { CAMERA } from '@/config/city.ts'
import { CLICK } from '@/config/ride.ts'

export interface CityInputActions {
  drag(dx: number, dy: number): void
  turn(right: number, up: number): void
  zoom(factor: number, x: number, y: number): void
  /** Called for every frame in which movement keys are held. Values from −1 to 1. */
  walk(right: number, forward: number, turn: number, seconds: number): void
  /** The first time somebody moves the camera. */
  touched(): void
  /** A short click or tap without moving. `finger` is less exact than a mouse. */
  click(x: number, y: number, finger: boolean): void
}

/** Keys by their place on the keyboard, so they also work with an Arabic layout. */
const KEYS: Readonly<Record<string, readonly [right: number, forward: number, turn: number]>> = {
  KeyW: [0, 1, 0],
  ArrowUp: [0, 1, 0],
  KeyS: [0, -1, 0],
  ArrowDown: [0, -1, 0],
  KeyD: [1, 0, 0],
  ArrowRight: [1, 0, 0],
  KeyA: [-1, 0, 0],
  ArrowLeft: [-1, 0, 0],
  KeyE: [0, 0, 1],
  KeyQ: [0, 0, -1],
}
const ZOOM_KEYS: Readonly<Record<string, number>> = {
  Equal: 1 / CAMERA.buttonStep,
  NumpadAdd: 1 / CAMERA.buttonStep,
  Minus: CAMERA.buttonStep,
  NumpadSubtract: CAMERA.buttonStep,
}

/**
 * Mouse: drag to move, right button or Shift to turn, wheel to zoom.
 * Fingers: one to move, two to zoom, turn and tilt. A click or tap without moving chooses a place.
 */
export class CityInput {
  /** Where the mouse is while no button is pressed, or null. Fingers don't hover. */
  hover: { readonly x: number; readonly y: number } | null = null
  /** A button or finger that may still become a click. */
  private press: { id: number; x: number; y: number; time: number } | null = null
  private readonly pointers = new Map<number, { x: number; y: number }>()
  private readonly held = new Set<string>()
  private readonly stop = new AbortController()
  private readonly canvas: HTMLCanvasElement
  private readonly actions: CityInputActions

  constructor(canvas: HTMLCanvasElement, actions: CityInputActions) {
    this.canvas = canvas
    this.actions = actions
    const options = { signal: this.stop.signal }
    canvas.addEventListener('pointerdown', (event) => this.down(event), options)
    canvas.addEventListener('pointermove', (event) => this.move(event), options)
    canvas.addEventListener('pointerup', (event) => this.up(event), options)
    canvas.addEventListener('pointerleave', () => (this.hover = null), options)
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
      canvas.addEventListener(name, (event) => this.pointers.delete(event.pointerId), options)
    canvas.addEventListener('contextmenu', (event) => event.preventDefault(), options)
    canvas.addEventListener('wheel', (event) => this.wheel(event), { ...options, passive: false })
    canvas.addEventListener('keydown', (event) => this.key(event), options)
    canvas.addEventListener('keyup', (event) => this.held.delete(event.code), options)
    canvas.addEventListener('blur', () => this.held.clear(), options)
  }

  update(seconds: number): void {
    if (this.held.size === 0) return
    const sum = [0, 0, 0]
    for (const code of this.held)
      KEYS[code]?.forEach((value, i) => (sum[i] = (sum[i] ?? 0) + value))
    const [right = 0, forward = 0, turn = 0] = sum
    if (right || forward || turn) this.actions.walk(right, forward, turn, seconds)
  }

  dispose(): void {
    this.stop.abort()
  }

  private down(event: PointerEvent): void {
    this.canvas.setPointerCapture(event.pointerId)
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    this.hover = null
    const { pointerId: id, clientX: x, clientY: y, timeStamp: time } = event
    // Only one finger or the left button alone can click. Everything else moves the camera.
    const plain =
      this.pointers.size === 1 && event.button === 0 && !event.shiftKey && !event.ctrlKey
    this.press = plain ? { id, x, y, time } : null
    this.actions.touched()
  }

  private up(event: PointerEvent): void {
    const { press } = this
    this.press = null
    if (press?.id !== event.pointerId || event.timeStamp - press.time > CLICK.longest) return
    const box = this.canvas.getBoundingClientRect()
    const finger = event.pointerType !== 'mouse'
    this.actions.click(event.clientX - box.left, event.clientY - box.top, finger)
  }

  private move(event: PointerEvent): void {
    if (event.pointerType === 'mouse' && event.buttons === 0) {
      const box = this.canvas.getBoundingClientRect()
      this.hover = { x: event.clientX - box.left, y: event.clientY - box.top }
    }
    if (this.press) {
      const { mouse, touch } = CLICK.still
      const way = Math.hypot(event.clientX - this.press.x, event.clientY - this.press.y)
      if (way > (event.pointerType === 'mouse' ? mouse : touch)) this.press = null
      // A finger is never quite still. The city only moves once it is clear that this is not a click.
      else return
    }
    const last = this.pointers.get(event.pointerId)
    if (!last) return
    const now = { x: event.clientX, y: event.clientY }
    const [dx, dy] = [now.x - last.x, now.y - last.y]
    const other = [...this.pointers].find(([id]) => id !== event.pointerId)?.[1]
    if (other) this.pinch(last, now, other)
    else if (event.buttons === 2 || event.buttons === 4 || event.shiftKey || event.ctrlKey)
      this.actions.turn(dx * CAMERA.turnSpeed, dy * CAMERA.turnSpeed)
    else this.actions.drag(dx, dy)
    this.pointers.set(event.pointerId, now)
  }

  private pinch(
    last: { x: number; y: number },
    now: { x: number; y: number },
    other: { x: number; y: number },
  ): void {
    const box = this.canvas.getBoundingClientRect()
    const before = Math.hypot(last.x - other.x, last.y - other.y)
    const after = Math.hypot(now.x - other.x, now.y - other.y)
    if (before < 8 || after < 8) return
    this.actions.zoom(
      before / after,
      (now.x + other.x) / 2 - box.left,
      (now.y + other.y) / 2 - box.top,
    )
    const angle = (p: { x: number; y: number }): number => Math.atan2(p.y - other.y, p.x - other.x)
    const twist = angle(now) - angle(last)
    const turn = Math.atan2(Math.sin(twist), Math.cos(twist))
    // Both fingers send their own movement, so each one counts for half of the tilt.
    this.actions.turn(-turn, ((now.y - last.y) / 2) * CAMERA.turnSpeed)
  }

  private wheel(event: WheelEvent): void {
    event.preventDefault()
    this.actions.touched()
    const box = this.canvas.getBoundingClientRect()
    // Some browsers count in lines instead of pixels.
    const pixels = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? event.deltaY * 33 : event.deltaY
    this.actions.zoom(
      Math.exp(Math.max(-400, Math.min(400, pixels)) * CAMERA.wheelSpeed),
      event.clientX - box.left,
      event.clientY - box.top,
    )
  }

  private key(event: KeyboardEvent): void {
    // Leave shortcuts such as Ctrl + D to the browser.
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const zoom = ZOOM_KEYS[event.code]
    if (!zoom && !KEYS[event.code]) return
    event.preventDefault()
    this.actions.touched()
    if (zoom) this.actions.zoom(zoom, this.canvas.clientWidth / 2, this.canvas.clientHeight / 2)
    else this.held.add(event.code)
  }
}
