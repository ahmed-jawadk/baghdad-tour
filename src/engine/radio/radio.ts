import { RADIO } from '@/config/radio.ts'
import type { RadioStation } from '@/content/radio-stations.ts'
import type { StationDirectory } from './radio-browser.ts'
import type { Speaker } from './speaker.ts'

/** `silent`: this station is off the air. `unreachable`: nobody answers, so it is probably the connection. */
export type RadioState = 'off' | 'tuning' | 'playing' | 'silent' | 'unreachable'

/** What the radio shows. */
export interface RadioNow {
  readonly station: RadioStation
  /** Its place on the dial, and how many stations there are. */
  readonly place: number
  readonly places: number
  readonly state: RadioState
  /** From 0 to 1. */
  readonly volume: number
}

/** Everything that keys and buttons can do with the radio. */
export type RadioAction = 'switch' | 'previous' | 'next' | 'quieter' | 'louder'

/** One step down or up. */
type Step = -1 | 1

/**
 * The radio on the motorcycle. It only plays while somebody rides and the sound is on. In between it remembers that
 * it was on. Nothing is asked from the internet before somebody turns it on.
 */
export class Radio {
  private readonly stations: readonly RadioStation[]
  private readonly directory: StationDirectory
  private readonly speaker: Speaker
  private readonly onChange: (now: RadioNow) => void
  private addresses: ReadonlyMap<string, string> | null = null
  private place: number
  private state: RadioState = 'off'
  private on = false
  private audible = false
  /** The way in which silent stations are skipped. */
  private step: Step = 1
  /** Silent stations in a row. */
  private misses = 0
  /** True until the station that somebody chose was heard once. */
  private chosen = false
  /** True once the current station was heard, so that a lost connection deserves a second try. */
  private heard = false
  /** Grows with every new station, so that late answers for an old one are ignored. */
  private attempt = 0
  private loud: number
  private timer: ReturnType<typeof setTimeout> | undefined

  constructor(options: {
    stations: readonly RadioStation[]
    directory: StationDirectory
    speaker: Speaker
    /** The station of the last visit. */
    first: string | null
    volume: number | null
    onChange: (now: RadioNow) => void
  }) {
    this.stations = options.stations
    this.directory = options.directory
    this.speaker = options.speaker
    this.onChange = options.onChange
    this.loud = options.volume ?? RADIO.volume.normal
    this.applyVolume()
    this.place = Math.max(
      0,
      options.stations.findIndex(({ id }) => id === options.first),
    )
    this.speaker.news = {
      onPlaying: () => this.playing(),
      onWaiting: () => this.waiting(),
      onLost: () => this.lost(),
    }
  }

  /** False while flying, with the sound off or in a hidden tab. */
  set mayPlay(yes: boolean) {
    if (yes === this.audible) return
    this.audible = yes
    if (!this.on) return
    if (yes) this.choose()
    else this.silence('off')
  }

  use(action: RadioAction): void {
    if (action === 'switch') this.toggle()
    else if (action === 'previous') this.turn(-1)
    else if (action === 'next') this.turn(1)
    // Nobody sees or hears the volume of a radio that is off.
    else if (this.state !== 'off')
      this.volume = this.loud + RADIO.volume.step * (action === 'louder' ? 1 : -1)
  }

  /** From 0 to 1. */
  set volume(share: number) {
    // Without rounding, many steps of 0.1 never come back to exactly 0.
    this.loud = Math.round(Math.max(0, Math.min(1, share)) * 100) / 100
    this.applyVolume()
    this.show(this.state)
  }

  private toggle(): void {
    this.on = !(this.on && this.audible)
    if (this.on) this.choose()
    else this.silence('off')
  }

  /** The next or the previous station. This also turns the radio on. */
  private turn(step: Step): void {
    // The first press turns it on where it was, so nobody skips a station without hearing it.
    if (!this.on) {
      this.toggle()
      return
    }
    this.step = step
    this.move()
    this.choose()
  }

  dispose(): void {
    clearTimeout(this.timer)
    this.attempt++
    this.speaker.news = null
    this.speaker.dispose()
  }

  private applyVolume(): void {
    // Ears hear the lower half of an even scale as almost the same, so it is squared.
    this.speaker.volume = this.loud ** 2
  }

  private move(): void {
    const { length } = this.stations
    this.place = (this.place + this.step + length) % length
  }

  /** Somebody wants to hear this station now. */
  private choose(): void {
    if (!this.audible) return
    this.misses = 0
    this.chosen = true
    this.speaker.touch()
    void this.tune()
  }

  private async tune(): Promise<void> {
    const station = this.stations[this.place]
    if (!station) return
    this.silence('tuning')
    const { attempt } = this
    try {
      this.addresses ??= await this.directory.addresses(this.stations.map(({ id }) => id))
    } catch {
      if (attempt === this.attempt) this.show('unreachable')
      return
    }
    if (attempt !== this.attempt) return
    const address = this.addresses.get(station.id)
    if (!address) {
      this.miss()
      return
    }
    this.heard = false
    this.wait(RADIO.tuneIn, () => this.miss())
    this.speaker.play(address)
  }

  private playing(): void {
    if (this.state !== 'tuning') return
    clearTimeout(this.timer)
    this.misses = 0
    this.heard = true
    const station = this.stations[this.place]
    if (this.chosen && station) this.directory.countListener(station.id)
    this.chosen = false
    this.show('playing')
  }

  private waiting(): void {
    if (this.state !== 'playing') return
    this.wait(RADIO.tuneIn, () => this.miss())
    this.show('tuning')
  }

  private lost(): void {
    if (this.state !== 'playing' && this.state !== 'tuning') return
    if (this.heard) void this.tune()
    else this.miss()
  }

  /** This station is off the air. Hands belong on the handlebar, so the radio looks for the next one by itself. */
  private miss(): void {
    this.misses++
    if (this.misses >= this.stations.length) {
      // Stations move, so the next try asks the directory again.
      this.addresses = null
      this.silence('unreachable')
      return
    }
    this.silence('silent')
    this.wait(RADIO.moveOn, () => {
      this.move()
      void this.tune()
    })
  }

  private silence(state: RadioState): void {
    clearTimeout(this.timer)
    this.attempt++
    this.speaker.stop()
    this.show(state)
  }

  private wait(seconds: number, then: () => void): void {
    clearTimeout(this.timer)
    this.timer = setTimeout(then, seconds * 1000)
  }

  private show(state: RadioState): void {
    this.state = state
    this.speaker.crackle = state === 'tuning' || state === 'silent'
    const station = this.stations[this.place]
    if (!station) return
    const { place, loud: volume } = this
    this.onChange({ station, place, places: this.stations.length, state, volume })
  }
}
