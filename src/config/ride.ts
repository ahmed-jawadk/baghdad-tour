const degrees = (value: number): number => (value * Math.PI) / 180

/** How much of the street is left while the radio plays the Quran: engine, wind and horns. */
export const HUSH = 0.3

/** How the motorcycle moves. Metres, seconds and radians. */
export const BIKE = {
  /** Between the points where the two wheels touch the ground. */
  wheelbase: 1.28,
  wheelRadius: 0.31,
  /** Half the width of the bike with its rider, for touching walls. */
  halfWidth: 0.36,
  /** How far in front of and behind the middle it can touch a wall. */
  reach: 0.62,
  /** Strongest pull when starting, and power for every kilogram, which decides how it pulls at speed. */
  pull: 5.2,
  power: 62,
  /** Air pushes back with the square of the speed. Together with `power` this gives a top speed of about 105 km/h. */
  air: 0.0021,
  rolling: 0.25,
  engineBrake: 1.1,
  brake: 8.4,
  /** Walking the bike backwards with your feet. */
  reverse: 1.5,
  /** Seconds to hold the brake at a standstill before it rolls back. */
  reverseAfter: 0.25,
  /** Strongest sideways pull in a bend. 7.4 is a lean of 37°. */
  corner: 7.4,
  /** Radius of the smallest circle at walking speed. */
  tightest: 2.3,
  /** How quickly the handlebar and the lean follow. Bigger is quicker. */
  steerFollow: 7,
  leanFollow: 7.5,
  /** Loose earth and grass hold the bike back and give less grip. */
  soft: { drag: 1.6, air: 0.006, grip: 0.62 },
  gravity: 9.81,
  /** The highest step a wheel climbs. Where two ramps overlap, the bike stays on its own one until they are level. */
  step: 0.3,
  /** How far the wheels reach down to stay on the ground. */
  springs: 0.13,
  /** The springs. Bigger is harder and faster. */
  stiffness: 13,
  /** How deep the wheels may sink into a kerb before the springs have to follow at once. */
  sink: 0.12,
} as const

/** Speeds in metres per second at which the gearbox changes up. The last one is the top. */
export const GEARS = [6, 11, 16.5, 22.5, 32] as const

export const CHASE = {
  /** Metres behind and above the bike, standing still and at full speed. */
  behind: [4.3, 6.1],
  above: [1.75, 2.05],
  /** The camera looks at a point this high above the ground and this far in front. */
  lookUp: 1.05,
  lookAhead: 2.6,
  /** View angle from top to bottom, standing still and at full speed. */
  angle: [degrees(52), degrees(68)],
  uprightAngle: [degrees(66), degrees(78)],
  fullSpeed: 28,
  follow: 5.2,
  /** How quickly the view reacts to speed, to the slope of the road and to its height. Smaller is calmer. */
  speedFollow: 1.6,
  slopeFollow: 3.2,
  heightFollow: 7,
  /** The share of a slope by which the view tilts. The rest you see as the road going up or down. */
  tiltShare: 0.75,
  /** The bike may move this far up and down in the picture before the camera has to follow at once. */
  slack: 0.3,
  /** Metres between the camera and a wall beside it, and above the ground. */
  keepAway: 0.5,
  lowest: 0.75,
  /** Looking around with the mouse returns to the front after this many seconds. */
  lookBackAfter: 1.4,
  lookSpeed: 0.0045,
  closest: 1.2,
  /** When a ride begins beside a famous place, the camera turns to it from lower down, so that it looks up at it. */
  asideTilt: -0.22,
  /** Seconds from the sky down to the bike. */
  landing: 2.1,
} as const

/** Clicking on a street to start there. */
export const CLICK = {
  /** Pixels that a mouse or a finger may move and still be a click, and milliseconds it may take. */
  still: { mouse: 5, touch: 12 },
  longest: 500,
  /** Pixels beside a street that still count, because from high up a street is very thin. */
  reach: { mouse: 8, touch: 20 },
  /** Metres beside a street that always count. */
  beside: 1.5,
  /** Looking along the ground more flatly than this, nobody can aim at a street. */
  flattest: 0.03,
  /**
   * Metres: how high bridges and how deep underpasses are, and how finely we look between them. `layer` must be less
   * than `BIKE.step`, because from further below a road counts as out of reach, and the click would go through it.
   */
  highestBridge: 20,
  deepest: 7,
  layer: 0.25,
  /** Metres that a street seen from far away may lie beside its detailed version. */
  farError: 60,
  /** Half the width of the bike with some space, so nobody starts inside a railing. */
  edge: 0.9,
} as const

/** Metres of city that must be there before you can ride. */
export const READY_AROUND = 260
/** How far in front of the bike new parts of the city are loaded first. */
export const LOAD_AHEAD = 7
/** Seconds of one simulation step. Pictures are blended between two steps. */
export const STEP = 1 / 60
/** Metres to search for a road when the ride begins or somebody is stuck. */
export const ROAD_SEARCH = 420
