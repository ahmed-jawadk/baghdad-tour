import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RADIO } from '../../src/config/radio.ts'
import { RADIO_STATIONS, type RadioStation } from '../../src/content/radio-stations.ts'
import { Leveller } from '../../src/engine/radio/leveller.ts'
import { Radio, type RadioNow } from '../../src/engine/radio/radio.ts'
import type { Speaker } from '../../src/engine/radio/speaker.ts'

const stations: RadioStation[] = ['a', 'b', 'c'].map((id) => ({
  id,
  name: { ar: id, en: id },
}))

function setUp(first: string | null = null, known = ['a', 'b', 'c']) {
  const shown: RadioNow[] = []
  const speaker = {
    news: null as Speaker['news'],
    ...{ volume: 0, crackle: false },
    touch: vi.fn(),
    play: vi.fn<Speaker['play']>(),
    stop: vi.fn(),
    dispose: vi.fn(),
  }
  const directory = {
    addresses: vi.fn(async () => new Map(known.map((id) => [id, `https://${id}.test/`]))),
    countListener: vi.fn(),
  }
  const radio = new Radio({
    ...{ stations, directory, speaker, first, volume: null },
    onChange: (now) => shown.push(now),
  })
  radio.mayPlay = true
  const now = (): string => `${shown.at(-1)?.station.id} ${shown.at(-1)?.state}`
  const wait = (seconds = 0): Promise<unknown> => vi.advanceTimersByTimeAsync(seconds * 1000)
  return { radio, speaker, directory, now, wait }
}

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

describe('the radio', () => {
  it('asks nobody for anything before it is turned on', async () => {
    const { directory, speaker, wait } = setUp()
    await wait(60)
    expect(directory.addresses).not.toHaveBeenCalled()
    expect(speaker.play).not.toHaveBeenCalled()
  })

  it('plays the station of the last visit, and counts one listener', async () => {
    const { radio, speaker, directory, now, wait } = setUp('b')
    radio.use('next')
    expect(now()).toBe('b tuning')
    await wait()
    expect(speaker.play).toHaveBeenCalledWith('https://b.test/')
    speaker.news?.onPlaying()
    expect(now()).toBe('b playing')
    expect(directory.countListener.mock.calls).toEqual([['b']])
  })

  it('goes around the dial in both directions', async () => {
    const { radio, now, wait } = setUp()
    radio.use('switch')
    radio.use('previous')
    await wait()
    expect(now()).toBe('c tuning')
    radio.use('next')
    expect(now()).toBe('a tuning')
  })

  it('only plays the last of several quick choices', async () => {
    const { radio, speaker, wait } = setUp()
    radio.use('switch')
    radio.use('next')
    radio.use('next')
    await wait()
    expect(speaker.play.mock.calls.map(([address]) => address)).toEqual(['https://c.test/'])
  })

  it('moves on by itself from a station that is off the air, in the same direction', async () => {
    const { radio, speaker, directory, now, wait } = setUp()
    radio.use('switch')
    radio.use('previous')
    await wait()
    speaker.news?.onLost()
    expect(now()).toBe('c silent')
    await wait(RADIO.moveOn)
    expect(now()).toBe('b tuning')
    await wait(RADIO.tuneIn)
    expect(now()).toBe('b silent')
    await wait(RADIO.moveOn)
    speaker.news?.onPlaying()
    expect(now()).toBe('a playing')
    expect(directory.countListener).toHaveBeenCalledTimes(1)
  })

  it('gives up after one round, and asks the directory again on the next try', async () => {
    const { radio, speaker, directory, now, wait } = setUp(null, [])
    radio.use('switch')
    await wait(RADIO.moveOn * 5)
    expect(now()).toBe('c unreachable')
    expect(speaker.play).not.toHaveBeenCalled()
    radio.use('next')
    await wait()
    expect(directory.addresses).toHaveBeenCalledTimes(2)
  })

  it('says so when no directory answers', async () => {
    const { radio, directory, now, wait } = setUp()
    directory.addresses.mockRejectedValueOnce(new Error('offline'))
    radio.use('switch')
    await wait()
    expect(now()).toBe('a unreachable')
  })

  it('tries a lost station once more before it moves on', async () => {
    const { radio, speaker, now, wait } = setUp()
    radio.use('switch')
    await wait()
    speaker.news?.onPlaying()
    speaker.news?.onLost()
    await wait()
    expect(now()).toBe('a tuning')
    expect(speaker.play).toHaveBeenCalledTimes(2)
    speaker.news?.onLost()
    expect(now()).toBe('a silent')
  })

  it('pauses above the city and goes on with the next ride', async () => {
    const { radio, speaker, now, wait } = setUp()
    radio.use('switch')
    await wait()
    speaker.news?.onPlaying()
    radio.mayPlay = false
    expect(now()).toBe('a off')
    await wait(60)
    expect(speaker.play).toHaveBeenCalledTimes(1)
    radio.mayPlay = true
    await wait()
    expect(speaker.play).toHaveBeenCalledTimes(2)
  })

  it('stays off after somebody turned it off', async () => {
    const { radio, speaker, now, wait } = setUp()
    radio.use('switch')
    radio.use('switch')
    await wait(60)
    expect(now()).toBe('a off')
    radio.mayPlay = false
    radio.mayPlay = true
    await wait()
    expect(speaker.play).not.toHaveBeenCalled()
  })

  it('changes the volume in steps, never below silence or above full', async () => {
    const { radio, speaker, wait } = setUp()
    const normal = RADIO.volume.normal ** 2
    expect(speaker.volume).toBe(normal)
    radio.use('quieter')
    expect(speaker.volume).toBe(normal)
    radio.use('switch')
    await wait()
    for (let i = 0; i < 12; i++) radio.use('quieter')
    expect(speaker.volume).toBe(0)
    for (let i = 0; i < 12; i++) radio.use('louder')
    expect(speaker.volume).toBe(1)
    expect(speaker.play).toHaveBeenCalledTimes(1)
  })

  it('crackles only between stations', async () => {
    const { radio, speaker, wait } = setUp(null, ['a', 'c'])
    radio.use('switch')
    expect(speaker.crackle).toBe(true)
    await wait()
    speaker.news?.onPlaying()
    expect(speaker.crackle).toBe(false)
    radio.use('next')
    await wait()
    expect(speaker.crackle).toBe(true)
    radio.use('switch')
    expect(speaker.crackle).toBe(false)
  })

  it('has every station once, with both names', () => {
    expect(new Set(RADIO_STATIONS.map(({ id }) => id)).size).toBe(RADIO_STATIONS.length)
    for (const { id, name } of RADIO_STATIONS) {
      expect(id).toMatch(/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/)
      expect(name.ar && name.en).toBeTruthy()
    }
  })
})

describe('the loudness of stations', () => {
  /** What comes out after some seconds of a station that is equally loud all the time. */
  const after = (leveller: Leveller, seconds: number, loud: number): number => {
    let change = 0
    for (let t = 0; t < seconds; t += RADIO.level.every) change = leveller.hear(loud)
    return loud + change
  }

  it.each([-7, -17, -36])('brings a station of %i decibels to the common loudness', (loud) => {
    expect(Math.abs(after(new Leveller(), 15, loud) - RADIO.loudness)).toBeLessThan(3)
  })

  it('never begins louder than the common loudness', () => {
    for (const loud of [-12, -20, -36])
      expect(loud + new Leveller().hear(loud)).toBeLessThanOrEqual(RADIO.loudness + 0.01)
  })

  it('turns sudden noise down within two seconds', () => {
    const leveller = new Leveller()
    after(leveller, 20, -30)
    expect(after(leveller, 2, -8)).toBeLessThan(RADIO.loudness + 5)
  })

  it('does not turn up the pauses of a recitation', () => {
    const leveller = new Leveller()
    const before = after(leveller, 20, -18)
    after(leveller, 4, -42)
    expect(-18 + leveller.hear(-80)).toBeLessThan(before + 6)
  })
})
