import { color, float, Fn, mix, select, smoothstep, vec2, vec3 } from 'three/tsl'
import { SHANASHEEL } from '@/config/facade.ts'
import {
  chance,
  detail,
  lines,
  rectangle,
  surfaceColour,
  type Float,
  type Vec2,
  type Vec3,
} from './parts.ts'

/** Metres between two posts. */
const POST_EVERY = 0.64
/** Heights where the carved panels end, where the windows end and where the coloured glass ends. */
const PANEL = 0.8
const WINDOW = 2.1
const GLASS = 2.62

/**
 * The side of a shanasheel. From the bottom up: carved panels, windows with a wooden lattice in front of a dark room,
 * half circles of coloured glass, and a frieze.
 */
export const shanasheelWood = Fn(([pixel]: [Vec2]) => {
  const [along, length, up] = [detail.x, detail.y, detail.z]
  const own = detail.w.mul(977).floor()
  const count = length.div(POST_EVERY).round().max(1)
  const width = length.div(count)
  const column = along.div(width).floor()
  const x = along.div(width).fract().sub(0.5).mul(width).toVar()
  const luck = chance(column, own, float(4))
  const half = width.mul(0.5)

  const grain = lines(up.add(luck), float(0.11), float(0.02)).mul(0.08).oneMinus()
  const wood = surfaceColour.mul(grain).mul(luck.mul(0.14).add(0.93)).toVar()
  const inPart = (from: number, to: number): Float =>
    smoothstep(from, from + 0.012, up).mul(smoothstep(to, to - 0.012, up))

  // Two panels above each other, each with a raised middle.
  const panel = rectangle(vec2(x, up.sub(PANEL / 2)), vec2(half.sub(0.07), PANEL / 2 - 0.09), pixel)
  const raised = rectangle(
    vec2(x, up.sub(PANEL / 2)),
    vec2(half.sub(0.12), PANEL / 2 - 0.16),
    pixel,
  )
  wood.mulAssign(mix(float(1), float(0.62), panel.sub(raised).clamp(0, 1)))

  const middle = (PANEL + WINDOW) / 2
  const place = vec2(x, up.sub(middle))
  const window = rectangle(place, vec2(half.sub(0.055), (WINDOW - PANEL) / 2 - 0.05), pixel)
  const slats = lines(x.add(up), float(0.085), float(0.013)).max(
    lines(x.sub(up).add(9), float(0.085), float(0.013)),
  )
  // From far away the lattice is too fine to see, and only its mixed colour is left.
  const far = smoothstep(0.02, 0.05, pixel.y)
  const lattice = mix(slats, float(0.42), far)
  const bars = lines(x.add(9), float(0.2), float(0.016)).max(lines(up, float(0.32), float(0.016)))
  const covered = select(luck.greaterThan(0.3), lattice, mix(bars, float(0.2), far))
  const room = mix(color('#17130f'), color('#4a3a2a'), luck.mul(0.5))
  wood.assign(mix(wood, mix(room, wood.mul(0.95), covered), window))

  // Glass in the old colours: blue, green, amber and red, like the pieces of an orange.
  const base = up.sub(WINDOW + 0.06)
  const radius = half.sub(0.07)
  const away = vec2(x, base).length()
  const round = smoothstep(pixel.y, pixel.y.negate(), away.sub(radius)).mul(
    smoothstep(0, 0.012, base),
  )
  const slice = base.atan(x).div(Math.PI / 5)
  const kind = chance(slice.floor(), column, own)
  const colours = mix(
    mix(color('#2f6f9a'), color('#3f8a5c'), select(kind.greaterThan(0.35), 1, 0)),
    mix(color('#d79a35'), color('#a8362b'), select(kind.greaterThan(0.82), 1, 0)),
    select(kind.greaterThan(0.6), 1, 0),
  )
  const lead = lines(slice.add(9), float(1), float(0.09)).max(
    smoothstep(0.02, 0, away.sub(radius.mul(0.36)).abs()),
  )
  wood.assign(mix(wood, mix(colours.mul(0.62), wood.mul(0.8), lead), round))

  const teeth = lines(along.add(9), float(0.1), float(0.022)).mul(0.4).oneMinus()
  wood.mulAssign(mix(float(1), teeth, inPart(GLASS + 0.06, SHANASHEEL.height - 0.08)))

  // Posts, and rails between the parts, catch the light.
  const posts = lines(along, width, float(0.045))
  const rails = [PANEL, WINDOW, GLASS].reduce<Float>(
    (sum, height) => sum.max(smoothstep(0.05, 0.03, up.sub(height).abs())),
    posts as unknown as Float,
  )
  wood.assign(mix(wood, surfaceColour.mul(1.22), rails.mul(0.85)))
  // The eaves above throw a shadow on the top.
  return vec3(wood).mul(
    smoothstep(SHANASHEEL.height, SHANASHEEL.height - 0.5, up)
      .mul(0.35)
      .add(0.65),
  ) as Vec3
})
