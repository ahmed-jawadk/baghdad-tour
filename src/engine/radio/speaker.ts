import { RADIO } from '@/config/radio.ts'
import { Crackle } from './crackle.ts'
import { Leveller } from './leveller.ts'

/** What a loudspeaker tells the radio. */
export interface SpeakerNews {
  /** Sound comes out. */
  onPlaying: () => void
  /** The connection is too slow for the moment. */
  onWaiting: () => void
  /** The station stopped, or never began. */
  onLost: () => void
}

export interface Speaker {
  news: SpeakerNews | null
  /** The knob: 0 is silent, 1 leaves everything as it is. */
  volume: number
  /** The noise of a dial between two stations. */
  crackle: boolean
  /** Call it in a click or key press. Some browsers only let a player make sound later if it was touched there. */
  touch(): void
  play(address: string): void
  /** Silent, and nothing is downloaded any more. */
  stop(): void
  dispose(): void
}

/** Plays a live stream. It shares the sound device of the motorcycle, which already falls silent in a hidden tab. */
export class StreamSpeaker implements Speaker {
  news: SpeakerNews | null = null
  private readonly audio = new Audio()
  /** Brings every station to the same loudness. */
  private readonly level: GainNode
  private readonly knob: GainNode
  private readonly noise: Crackle
  /** Hears the station as it is sent, before we change anything. */
  private readonly ear: AnalyserNode
  private readonly wave: Float32Array<ArrayBuffer>
  private listening: ReturnType<typeof setInterval> | undefined
  private readonly limiter: DynamicsCompressorNode
  private readonly context: AudioContext
  private readonly stopped = new AbortController()

  constructor(context: AudioContext) {
    this.context = context
    const { audio } = this
    // Without this, the browser doesn't let us change how loud a foreign stream is.
    audio.crossOrigin = 'anonymous'
    audio.preload = 'none'
    this.level = context.createGain()
    this.knob = context.createGain()
    this.ear = context.createAnalyser()
    this.ear.fftSize = 16_384
    this.wave = new Float32Array(this.ear.fftSize)
    // A quiet station is made much louder, so a sudden advertisement must not hurt.
    this.limiter = context.createDynamicsCompressor()
    this.limiter.threshold.value = -10
    this.limiter.knee.value = 6
    this.limiter.ratio.value = 12
    // The knob comes last. In front of the limiter, every change of the volume would be evened out again.
    context
      .createMediaElementSource(audio)
      .connect(this.ear)
      .connect(this.level)
      .connect(this.limiter)
      .connect(this.knob)
      .connect(context.destination)
    this.noise = new Crackle(context, this.knob)
    const options = { signal: this.stopped.signal }
    audio.addEventListener('playing', () => this.news?.onPlaying(), options)
    audio.addEventListener('waiting', () => this.news?.onWaiting(), options)
    // A live station never ends, so an end is a lost connection.
    for (const name of ['ended', 'error'] as const)
      audio.addEventListener(name, () => audio.hasAttribute('src') && this.news?.onLost(), options)
  }

  set volume(share: number) {
    this.knob.gain.setTargetAtTime(share, this.context.currentTime, 0.03)
  }

  set crackle(on: boolean) {
    this.noise.on = on
  }

  touch(): void {
    if (!this.audio.hasAttribute('src')) this.audio.load()
  }

  play(address: string): void {
    const { audio } = this
    this.listen()
    audio.src = address
    audio.play().catch((error: unknown) => {
      // Choosing another station interrupts this one, and a dead station reports itself as an error event.
      const refused = error instanceof DOMException && error.name === 'NotAllowedError'
      if (refused) this.news?.onLost()
    })
  }

  stop(): void {
    clearInterval(this.listening)
    this.audio.pause()
    this.audio.removeAttribute('src')
    this.audio.load()
  }

  dispose(): void {
    this.stopped.abort()
    this.stop()
    this.noise.dispose()
    this.level.disconnect()
    this.knob.disconnect()
    this.limiter.disconnect()
  }

  private listen(): void {
    const { ear, wave, level, context } = this
    const leveller = new Leveller()
    const change = (soon: number): void => {
      ear.getFloatTimeDomainData(wave)
      const power = wave.reduce((sum, value) => sum + value * value, 0) / wave.length
      const decibels = leveller.hear(10 * Math.log10(power + 1e-10))
      level.gain.setTargetAtTime(10 ** (decibels / 20), context.currentTime, soon)
    }
    clearInterval(this.listening)
    change(0.001)
    this.listening = setInterval(change, RADIO.level.every * 1000, 0.15)
  }
}
