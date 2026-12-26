import { ZOOM } from '@/config/map.ts'

export interface PointerActions {
  pan(dx: number, dy: number): void
  zoom(factor: number, x: number, y: number): void
  click(x: number, y: number): void
}

const CLICK_DISTANCE = 6
const KEY_STEP = 80

/** Mouse, touch, pen and keyboard control for the map. Returns a function that removes everything again. */
export function listenToPointer(canvas: HTMLCanvasElement, actions: PointerActions): () => void {
  const pointers = new Map<number, { x: number; y: number }>()
  let travelled = 0
  const stop = new AbortController()
  const options = { signal: stop.signal }
  const position = (event: MouseEvent): { x: number; y: number } => {
    const box = canvas.getBoundingClientRect()
    return { x: event.clientX - box.left, y: event.clientY - box.top }
  }
  const spread = (): { x: number; y: number; distance: number } | null => {
    const [a, b] = [...pointers.values()]
    return a && b
      ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.hypot(a.x - b.x, a.y - b.y) }
      : null
  }

  canvas.addEventListener(
    'pointerdown',
    (event) => {
      canvas.setPointerCapture(event.pointerId)
      if (pointers.size === 0) travelled = 0
      pointers.set(event.pointerId, position(event))
    },
    options,
  )

  canvas.addEventListener(
    'pointermove',
    (event) => {
      const last = pointers.get(event.pointerId)
      if (!last) return
      const before = spread()
      const now = position(event)
      pointers.set(event.pointerId, now)
      const after = spread()
      if (before && after) {
        travelled = Infinity
        actions.pan(after.x - before.x, after.y - before.y)
        if (before.distance > 0) actions.zoom(after.distance / before.distance, after.x, after.y)
        return
      }
      travelled += Math.hypot(now.x - last.x, now.y - last.y)
      if (travelled > CLICK_DISTANCE) actions.pan(now.x - last.x, now.y - last.y)
    },
    options,
  )

  canvas.addEventListener(
    'pointerup',
    (event) => {
      if (pointers.delete(event.pointerId) && pointers.size === 0 && travelled <= CLICK_DISTANCE) {
        const { x, y } = position(event)
        actions.click(x, y)
      }
    },
    options,
  )
  canvas.addEventListener('pointercancel', (event) => pointers.delete(event.pointerId), options)

  canvas.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault()
      const { x, y } = position(event)
      actions.zoom(Math.exp(-event.deltaY * ZOOM.wheelSpeed), x, y)
    },
    { ...options, passive: false },
  )

  canvas.addEventListener(
    'keydown',
    (event) => {
      const middle = [canvas.clientWidth / 2, canvas.clientHeight / 2] as const
      const keys: Partial<Record<string, () => void>> = {
        ArrowUp: () => actions.pan(0, KEY_STEP),
        ArrowDown: () => actions.pan(0, -KEY_STEP),
        ArrowLeft: () => actions.pan(KEY_STEP, 0),
        ArrowRight: () => actions.pan(-KEY_STEP, 0),
        '+': () => actions.zoom(ZOOM.buttonStep, ...middle),
        '=': () => actions.zoom(ZOOM.buttonStep, ...middle),
        '-': () => actions.zoom(1 / ZOOM.buttonStep, ...middle),
        Enter: () => actions.click(...middle),
      }
      const run = keys[event.key]
      if (!run) return
      event.preventDefault()
      run()
    },
    options,
  )

  return () => stop.abort()
}
