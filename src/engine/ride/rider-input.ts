import type { Controls } from './motorcycle.ts'

/** Keys by their place on the keyboard, so they also work with an Arabic layout. */
const THROTTLE = ['KeyW', 'ArrowUp']
const BRAKE = ['KeyS', 'ArrowDown', 'Space']
const LEFT = ['KeyA', 'ArrowLeft']
const RIGHT = ['KeyD', 'ArrowRight']
const DRIVING = [...THROTTLE, ...BRAKE, ...LEFT, ...RIGHT]
/** A stick that is almost in the middle counts as the middle. */
const DEAD = 0.12

export interface RiderActions {
  /** Back to the nearest street. */
  rescue(): void
  leave(): void
}

/** Keyboard, gamepad and the touch buttons of the interface, together as one pair of hands. */
export class RiderInput {
  /** Set by the touch buttons. */
  touch: Controls = { throttle: 0, brake: 0, steer: 0 }
  private readonly held = new Set<string>()
  private readonly stop = new AbortController()
  private readonly actions: RiderActions
  private enabled = false

  constructor(actions: RiderActions) {
    this.actions = actions
    const options = { signal: this.stop.signal }
    window.addEventListener('keydown', (event) => this.key(event), options)
    window.addEventListener('keyup', (event) => this.held.delete(event.code), options)
    window.addEventListener('blur', () => this.held.clear(), options)
  }

  set active(on: boolean) {
    this.enabled = on
    this.held.clear()
    this.touch = { throttle: 0, brake: 0, steer: 0 }
  }

  read(): Controls {
    const on = (codes: readonly string[]): number => (codes.some((c) => this.held.has(c)) ? 1 : 0)
    const pad = navigator.getGamepads?.().find((p) => p?.connected && p.mapping === 'standard')
    const stick = pad?.axes[0] ?? 0
    const steer = Math.abs(stick) > DEAD ? stick : 0
    const { touch } = this
    return {
      throttle: Math.max(on(THROTTLE), touch.throttle, pad?.buttons[7]?.value ?? 0),
      brake: Math.max(on(BRAKE), touch.brake, pad?.buttons[6]?.value ?? 0),
      steer: Math.max(-1, Math.min(1, on(RIGHT) - on(LEFT) + touch.steer + steer)),
    }
  }

  dispose(): void {
    this.stop.abort()
  }

  private key(event: KeyboardEvent): void {
    if (!this.enabled || event.ctrlKey || event.metaKey || event.altKey) return
    // Space and arrows must still work on a button or in a list that has the focus.
    const { target } = event
    if (target instanceof Element && target.closest('button, a, input, select, [role=dialog]')) {
      if (event.code === 'Space' || event.code === 'Enter') return
    }
    if (DRIVING.includes(event.code)) this.held.add(event.code)
    else if (event.code === 'KeyR' && !event.repeat) this.actions.rescue()
    else if (event.code === 'Escape' && !event.repeat) this.actions.leave()
    else return
    event.preventDefault()
  }
}
