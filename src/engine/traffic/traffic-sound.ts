import type { VehicleKind } from '@/config/traffic.ts'
import { engineBuffer, type SoundOutlet } from '@/engine/ride/engine-sound.ts'
import type { Mover } from './senses.ts'
import type { Traffic, You } from './traffic.ts'
import type { Vehicle } from './vehicle.ts'

/** Metres. Further away the city itself is louder. */
const HEARD = 45
/** Metres at which something is half as loud. */
const HALF = 7
const LOUDNESS = { engine: 0.5, horn: 0.16, bell: 0.3 } as const

/** Two kinds of engine: small ones that rattle, and diesels that hum. How many bangs per second, standing and driving. */
const ENGINES = {
  small: { recorded: 26, brightness: 0.75, idle: 16, fast: 44, muffler: 1300 },
  diesel: { recorded: 34, brightness: 0.22, idle: 22, fast: 48, muffler: 520 },
} as const
type Engine = keyof typeof ENGINES
const ENGINE_OF: Partial<Readonly<Record<VehicleKind, Engine>>> = {
  motorcycle: 'small',
  tuktuk: 'small',
  kia: 'diesel',
  hiace: 'diesel',
  bus: 'diesel',
  doubleDecker: 'diesel',
}
/** Hertz of the two notes of a horn. */
const HORNS: Partial<Readonly<Record<VehicleKind, readonly [number, number]>>> = {
  motorcycle: [510, 610],
  tuktuk: [470, 560],
  bicycle: [2100, 2650],
  kia: [395, 495],
  hiace: [415, 520],
  bus: [260, 330],
  doubleDecker: [250, 315],
}
const VOICES_EACH = 2

interface Voice {
  readonly engine: Engine
  readonly source: AudioBufferSourceNode
  readonly volume: GainNode
  readonly side: StereoPannerNode
}

/** What you hear of the others: the engines closest to you, their horns, and the bell of the tram. */
export class TrafficSound {
  private readonly outlet: SoundOutlet
  private readonly voices: readonly Voice[]
  private ears: You = { x: 0, y: 0, up: 0, heading: 0, speed: 0 }

  constructor(outlet: SoundOutlet) {
    this.outlet = outlet
    const { context, input } = outlet
    this.voices = (Object.keys(ENGINES) as Engine[]).flatMap((engine) => {
      const { recorded, brightness, muffler } = ENGINES[engine]
      const buffer = engineBuffer(context, recorded, brightness)
      return Array.from({ length: VOICES_EACH }, (_, i): Voice => {
        const source = context.createBufferSource()
        source.buffer = buffer
        source.loop = true
        source.start(0, i * 0.37)
        const dull = context.createBiquadFilter()
        dull.type = 'lowpass'
        dull.frequency.value = muffler
        const volume = context.createGain()
        volume.gain.value = 0
        const side = context.createStereoPanner()
        source.connect(dull).connect(volume).connect(side).connect(input)
        return { engine, source, volume, side }
      })
    })
  }

  update({ vehicles }: Traffic, you: You): void {
    this.ears = you
    const now = this.outlet.context.currentTime
    const near = vehicles
      .map((vehicle) => ({ vehicle, away: Math.hypot(vehicle.x - you.x, vehicle.y - you.y) }))
      .filter(({ away }) => away < HEARD)
      .sort((a, b) => a.away - b.away)
    for (const engine of Object.keys(ENGINES) as Engine[]) {
      const heard = near.filter(({ vehicle }) => ENGINE_OF[vehicle.kind] === engine)
      this.voices
        .filter((voice) => voice.engine === engine)
        .forEach(({ source, volume, side }, i) => {
          const found = heard[i]
          const loud = found ? this.loudnessAt(found.away) * LOUDNESS.engine : 0
          volume.gain.setTargetAtTime(loud, now, 0.12)
          if (!found) return
          const { idle, fast, recorded } = ENGINES[engine]
          const share = Math.min(1, found.vehicle.speed / found.vehicle.type.speed)
          source.playbackRate.setTargetAtTime((idle + (fast - idle) * share) / recorded, now, 0.15)
          side.pan.setTargetAtTime(this.sideOf(found.vehicle), now, 0.08)
        })
    }
  }

  /** Two short, friendly beeps. */
  horn(from: Vehicle): void {
    const notes = HORNS[from.kind]
    if (!notes) return
    const { context } = this.outlet
    const loud = this.loudnessAt(Math.hypot(from.x - this.ears.x, from.y - this.ears.y))
    for (const start of [0, 0.24]) {
      const at = context.currentTime + start
      const volume = this.place(from)
      volume.gain.setValueAtTime(0, at)
      volume.gain.linearRampToValueAtTime(loud * LOUDNESS.horn, at + 0.012)
      volume.gain.setValueAtTime(loud * LOUDNESS.horn, at + 0.13)
      volume.gain.linearRampToValueAtTime(0, at + 0.16)
      for (const hertz of notes) {
        const note = context.createOscillator()
        note.type = 'sawtooth'
        note.frequency.value = hertz
        note.connect(volume)
        note.start(at)
        note.stop(at + 0.18)
      }
    }
  }

  /** Ding, ding. */
  bell(from: Mover): void {
    const { context } = this.outlet
    const loud = this.loudnessAt(Math.hypot(from.x - this.ears.x, from.y - this.ears.y))
    if (loud < 0.02) return
    for (const start of [0, 0.42]) {
      const at = context.currentTime + start
      // A bell has notes that don't fit together. The higher they are, the sooner they fade.
      for (const [hertz, share, fade] of [
        [780, 1, 1.1],
        [1570, 0.55, 0.7],
        [2340, 0.4, 0.45],
        [4210, 0.22, 0.2],
      ] as const) {
        const volume = this.place(from)
        volume.gain.setValueAtTime(loud * LOUDNESS.bell * share, at)
        volume.gain.exponentialRampToValueAtTime(0.0001, at + fade)
        const note = context.createOscillator()
        note.frequency.value = hertz
        note.connect(volume)
        note.start(at)
        note.stop(at + fade)
      }
    }
  }

  private loudnessAt(away: number): number {
    return away > HEARD * 2 ? 0 : 1 / (1 + (away / HALF) ** 2)
  }

  /** −1 is on your left and 1 on your right. */
  private sideOf({ x, y }: { readonly x: number; readonly y: number }): number {
    const { ears } = this
    const [dx, dy] = [x - ears.x, y - ears.y]
    const right = dx * Math.cos(ears.heading) - dy * Math.sin(ears.heading)
    return Math.max(-0.85, Math.min(0.85, right / Math.max(4, Math.hypot(dx, dy))))
  }

  private place(from: Mover): GainNode {
    const { context, input } = this.outlet
    const [volume, side] = [context.createGain(), context.createStereoPanner()]
    volume.gain.value = 0
    side.pan.value = this.sideOf(from)
    volume.connect(side).connect(input)
    return volume
  }
}
