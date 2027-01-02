import type { RadioAction } from '@/engine/radio/radio.ts'
import type { Controls } from './motorcycle.ts'

/** Keys by their place on the keyboard, so they also work with an Arabic layout. */
const THROTTLE = ['KeyW', 'ArrowUp']
const BRAKE = ['KeyS', 'ArrowDown', 'Space']
const LEFT = ['KeyA', 'ArrowLeft']
const RIGHT = ['KeyD', 'ArrowRight']
const DRIVING = [...THROTTLE, ...BRAKE, ...LEFT, ...RIGHT]
/** Beside the left hand on W, A, S and D, and free for it when the right hand uses the arrows. */
const RADIO_KEYS: Readonly<Record<string, RadioAction>> = {
  KeyF: 'switch',
  KeyQ: 'previous',
  KeyE: 'next',
  KeyZ: 'quieter',
  KeyX: 'louder',
}
/** On a gamepad: the cross on the left, and the top one of the four buttons on the right. */
const RADIO_BUTTONS: ReadonlyMap<number, RadioAction> = new Map([
  [3, 'switch'],
  [14, 'previous'],
  [15, 'next'],
  [13, 'quieter'],
  [12, 'louder'],
])
/** A stick that is almost in the middle counts as the middle. */
const DEAD = 0.12

export interface RiderActions {
  /** Back to the nearest street. */
  rescue(): void
  leave(): void
  radio(action: RadioAction): void
  /** All sound off, or on again. */
  mute(): void
}

/** Keyboard, gamepad and the touch buttons of the interface, together as one pair of hands. */
export class RiderInput {
  /** Set by the touch buttons. */
  touch: Controls = { throttle: 0, brake: 0, steer: 0 }
  private readonly held = new Set<string>()
  private readonly heldButtons = new Set<number>()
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
    this.useRadio(pad?.buttons)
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

  /** A gamepad only says what is pressed now, so we remember what was pressed a moment ago. */
  private useRadio(buttons: readonly GamepadButton[] | undefined): void {
    for (const [button, action] of RADIO_BUTTONS) {
      if (!buttons?.[button]?.pressed) this.heldButtons.delete(button)
      else if (!this.heldButtons.has(button)) {
        this.heldButtons.add(button)
        this.actions.radio(action)
      }
    }
  }

  private key(event: KeyboardEvent): void {
    if (!this.enabled || event.ctrlKey || event.metaKey || event.altKey) return
    // Space and arrows must still work on a button or in a list that has the focus.
    const { target } = event
    if (target instanceof Element && target.closest('button, a, input, select, [role=dialog]')) {
      if (event.code === 'Space' || event.code === 'Enter') return
      if (event.code.startsWith('Arrow') && target.closest('input')) return
    }
    const radio = RADIO_KEYS[event.code]
    if (DRIVING.includes(event.code)) this.held.add(event.code)
    else if (radio) {
      // Only the volume goes on while the key is held.
      if (!event.repeat || radio === 'quieter' || radio === 'louder') this.actions.radio(radio)
    } else if (event.code === 'KeyR' && !event.repeat) this.actions.rescue()
    else if (event.code === 'Escape' && !event.repeat) this.actions.leave()
    else if (event.code === 'KeyM' && !event.repeat) this.actions.mute()
    else return
    event.preventDefault()
  }
}
