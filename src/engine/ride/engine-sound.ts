import { HUSH } from '@/config/ride.ts'
import { seededRandom } from '@/shared/random.ts'
import type { BikeState } from './motorcycle.ts'

const RATE = 32_000
/** Explosions in one second of the recorded engine. A one-cylinder engine fires every second turn. */
const LOW = 14
const HIGH = 42
const IDLE = 11
const FASTEST = 68
const LOUDNESS = 0.42

/** Different bangs to choose from. Calculating every single one would stop the picture for half a second. */
const BANGS = 4

function recordBang(random: () => number, brightness: number): Float32Array {
  // Notes of the exhaust pipe: hertz, loudness and how quickly they fade.
  const notes = [
    [82, 1, 26],
    [131, 0.7, 34],
    [214, 0.42 * brightness, 46],
    [388, 0.26 * brightness, 70],
    [720, 0.12 * brightness, 110],
  ] as const
  let hiss = 0
  return new Float32Array(RATE * 0.16).map((_, i) => {
    const t = i / RATE
    let value = 0
    for (const [hertz, loud, fade] of notes)
      value += Math.sin(t * hertz * Math.PI * 2) * loud * Math.exp(-t * fade)
    hiss += (random() * 2 - 1 - hiss) * 0.35
    value += hiss * 0.5 * brightness * Math.exp(-t * 60)
    return value * Math.min(1, t * 900)
  })
}

/**
 * A few seconds of a small one-cylinder engine, calculated instead of recorded. Every explosion is a short, dull bang
 * in the exhaust with some hiss, and no two are quite the same.
 */
export function engineBuffer(
  context: AudioContext,
  perSecond: number,
  brightness: number,
): AudioBuffer {
  const bangs = Math.round(perSecond * 2)
  const every = Math.round(RATE / perSecond)
  const buffer = context.createBuffer(1, bangs * every, RATE)
  const wave = buffer.getChannelData(0)
  const random = seededRandom(perSecond)
  const recorded = Array.from({ length: BANGS }, () => recordBang(random, brightness))
  for (let bang = 0; bang < bangs; bang++) {
    const start = bang * every + Math.round(random() * every * 0.03)
    const power = 0.82 + random() * 0.18
    const sound = recorded[Math.floor(random() * BANGS)]
    // The end of the last bang belongs to the beginning, so the loop has no gap.
    sound?.forEach((value, i) => {
      const at = (start + i) % wave.length
      wave[at] = (wave[at] ?? 0) + value * power
    })
  }
  const loudest = wave.reduce((most, v) => Math.max(most, Math.abs(v)), 0.001)
  wave.forEach((v, i) => (wave[i] = (v / loudest) * 0.9))
  return buffer
}

function noiseBuffer(context: AudioContext): AudioBuffer {
  const buffer = context.createBuffer(1, RATE * 2, RATE)
  const random = seededRandom(3)
  buffer.getChannelData(0).forEach((_, i, wave) => (wave[i] = random() * 2 - 1))
  return buffer
}

/** Where other sounds of the street can join in. They fall silent together with the motorcycle. */
export interface SoundOutlet {
  readonly context: AudioContext
  readonly input: AudioNode
}

/**
 * Engine, wind and bumps. Make it while the city is loading: opening the sound device stops the picture for a moment.
 * It stays silent until `wake` is called in a click, because browsers ask for that.
 */
export class EngineSound {
  private readonly context = new AudioContext()
  private readonly master = this.context.createGain()
  private readonly muffler = this.context.createBiquadFilter()
  private readonly voices: { source: AudioBufferSourceNode; volume: GainNode; bangs: number }[]
  private readonly noise = noiseBuffer(this.context)
  private readonly wind = this.context.createGain()
  private readonly stop = new AbortController()
  private muted = false
  private hushed = false
  private share = 1
  private playing = false
  private woken = false

  constructor() {
    const { context, master, muffler } = this
    master.gain.value = 0
    master.connect(context.destination)
    muffler.type = 'lowpass'
    muffler.Q.value = 0.6
    muffler.connect(master)
    this.voices = [
      [LOW, 0.55],
      [HIGH, 1],
    ].map(([bangs = LOW, brightness = 1]) => {
      const source = this.loop(engineBuffer(context, bangs, brightness))
      const volume = context.createGain()
      source.connect(volume).connect(muffler)
      return { source, volume, bangs }
    })
    const air = context.createBiquadFilter()
    air.type = 'bandpass'
    air.frequency.value = 520
    air.Q.value = 0.4
    this.wind.gain.value = 0
    this.loop(this.noise).connect(air).connect(this.wind).connect(master)
    document.addEventListener('visibilitychange', () => this.awake(), { signal: this.stop.signal })
  }

  get outlet(): SoundOutlet {
    return { context: this.context, input: this.master }
  }

  wake(): void {
    this.woken = true
    this.awake()
  }

  start(): void {
    this.playing = true
    this.fade()
  }

  /** Fades out, for flying over the city. */
  pause(): void {
    this.playing = false
    this.fade()
  }

  set mute(on: boolean) {
    this.muted = on
    this.fade()
  }

  /** From 0 to 1. Ears hear the lower half of an even scale as almost the same, so it is squared. */
  set volume(share: number) {
    this.share = share ** 2
    this.fade(0.03)
  }

  /** Steps back behind something that deserves quiet. */
  set hush(on: boolean) {
    if (on === this.hushed) return
    this.hushed = on
    this.fade(0.5)
  }

  update({ revs, load, speed }: BikeState): void {
    const now = this.context.currentTime
    const soon = 0.04
    const bangs = IDLE + (FASTEST - IDLE) * Math.max(0, revs) ** 0.9
    // Two recordings, one slow and one fast. Playing only one of them faster and faster would sound like a toy.
    const high = Math.max(0, Math.min(1, (bangs - 18) / 22))
    const [slow, fast] = [Math.cos((high * Math.PI) / 2), Math.sin((high * Math.PI) / 2)]
    this.voices.forEach(({ source, volume, bangs: own }, i) => {
      source.playbackRate.setTargetAtTime(bangs / own, now, soon)
      volume.gain.setTargetAtTime((i === 0 ? slow : fast) * (0.5 + load * 0.5), now, soon)
    })
    this.muffler.frequency.setTargetAtTime(420 + load * 1500 + revs * 1500, now, soon)
    this.wind.gain.setTargetAtTime(Math.min(0.32, (speed / 30) ** 2 * 0.3), now, 0.1)
  }

  /** A dull knock: a kerb, a landing or a wall. `strength` goes from 0 to 1. */
  knock(strength: number): void {
    if (strength < 0.05) return
    const { context } = this
    const source = context.createBufferSource()
    source.buffer = this.noise
    const dull = context.createBiquadFilter()
    dull.type = 'lowpass'
    dull.frequency.value = 150 + strength * 260
    const volume = context.createGain()
    const now = context.currentTime
    volume.gain.setValueAtTime(Math.min(1.6, strength * 2), now)
    volume.gain.exponentialRampToValueAtTime(0.001, now + 0.16)
    source.connect(dull).connect(volume).connect(this.master)
    source.start(now, Math.random(), 0.2)
  }

  dispose(): void {
    this.stop.abort()
    void this.context.close()
  }

  private loop(buffer: AudioBuffer): AudioBufferSourceNode {
    const source = this.context.createBufferSource()
    source.buffer = buffer
    source.loop = true
    source.start()
    return source
  }

  /** Silent in a background tab. */
  private awake(): void {
    if (!this.woken) return
    if (document.hidden) void this.context.suspend()
    else void this.context.resume()
  }

  private fade(seconds = 0.12): void {
    const heard = this.playing && !this.muted
    const loud = heard ? LOUDNESS * this.share * (this.hushed ? HUSH : 1) : 0
    this.master.gain.setTargetAtTime(loud, this.context.currentTime, seconds)
  }
}
