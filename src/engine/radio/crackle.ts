import { RADIO } from '@/config/radio.ts'
import { seededRandom } from '@/shared/random.ts'

const SECONDS = 3

/** The noise of a dial between two stations: hiss that swells like waves, with a few cracks in it. */
function noise(context: AudioContext): AudioBuffer {
  const rate = context.sampleRate
  const buffer = context.createBuffer(1, rate * SECONDS, rate)
  const random = seededRandom(7)
  let crack = 0
  buffer.getChannelData(0).forEach((_, i, wave) => {
    // Whole waves only, so that the end fits the beginning.
    const turn = (i / wave.length) * Math.PI * 2
    const swell = 0.6 + 0.25 * Math.sin(turn * 2) + 0.15 * Math.sin(turn * 7)
    if (random() < 9 / rate) crack = 1
    crack *= 0.997
    wave[i] = (random() * 2 - 1) * Math.min(1, swell * 0.5 + crack)
  })
  return buffer
}

/** Calculated like the engine, not recorded. */
export class Crackle {
  private readonly context: AudioContext
  private readonly volume: GainNode
  private readonly source: AudioBufferSourceNode
  private heard = false

  constructor(context: AudioContext, output: AudioNode) {
    this.context = context
    this.volume = context.createGain()
    this.volume.gain.value = 0
    this.source = context.createBufferSource()
    this.source.buffer = noise(context)
    this.source.loop = true
    const small = context.createBiquadFilter()
    small.type = 'bandpass'
    small.frequency.value = 1700
    small.Q.value = 0.5
    this.source.connect(small).connect(this.volume).connect(output)
    this.source.start()
  }

  set on(yes: boolean) {
    if (yes === this.heard) return
    this.heard = yes
    const { gain } = this.volume
    const now = this.context.currentTime
    const { loud, soft, after } = RADIO.crackle
    gain.cancelScheduledValues(now)
    gain.setTargetAtTime(yes ? loud : 0, now, yes ? 0.02 : 0.08)
    // A station that takes long must not hiss at you all the time.
    if (yes) gain.setTargetAtTime(soft, now + after, 0.4)
  }

  dispose(): void {
    this.source.stop()
    this.volume.disconnect()
  }
}
