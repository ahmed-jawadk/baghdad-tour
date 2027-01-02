/** How the radio on the motorcycle finds and plays stations. Seconds and decibels. */
export const RADIO = {
  /** Lists the computers that hold the directory of Radio Browser. They ask every program to choose one at random. */
  serverList: 'https://all.api.radio-browser.info/json/servers',
  /** For when the list itself doesn't answer. */
  knownServers: ['de1.api.radio-browser.info', 'fi1.api.radio-browser.info'],
  /** A directory that takes longer than this is skipped. */
  answer: 6,
  /** A station that is silent for this long counts as off the air. */
  tuneIn: 12,
  /** How long you can read that a station is off the air before the next one is tried. */
  moveOn: 2.5,
  /** Every station is brought to this loudness. At `normal` volume it is then as loud as the engine at full throttle. */
  loudness: -14,
  /**
   * How a station is brought to that loudness. It is measured `every` few seconds, starting from a `guess` that is
   * rather loud, because a station should fade in and not frighten anybody. Below `silence` nobody is speaking.
   * `louder` and `quieter` say how much one measurement counts, `most` and `least` how far a station is changed.
   */
  level: {
    every: 0.4,
    guess: -12,
    silence: -55,
    louder: 0.3,
    quieter: 0.02,
    most: 24,
    least: -14,
  },
  /** From 0 to 1. At 1 a station comes out as it is: more would distort it. `normal` is for the first visit. */
  volume: { normal: 0.8, step: 0.1 },
  /** The noise between two stations, and how soft it gets `after` some seconds. */
  crackle: { loud: 0.8, soft: 0.22, after: 1.2 },
} as const
