/**
 * Soft shapes for sculpture. Each one answers a single question: how far is this point from my surface? The answer is
 * negative inside. That is called a signed distance field, and shapes described like this can melt into each other
 * like clay.
 */

/** The length of an arrow. Math.hypot would be many times slower, and this runs millions of times for one figure. */
const size = (x: number, y: number, z: number): number => Math.sqrt(x * x + y * y + z * z)

/** Metres to the right, up and towards the viewer. */
export type Point = readonly [right: number, up: number, out: number]

export interface Shape {
  /** The smallest box around the shape: three lowest and three highest numbers. */
  readonly low: Point
  readonly high: Point
  readonly distance: (right: number, up: number, out: number) => number
}

const around = (points: readonly Point[], reach: number): Pick<Shape, 'low' | 'high'> => {
  const side = (axis: 0 | 1 | 2, pick: (...values: number[]) => number): number =>
    pick(...points.map((p) => p[axis]))
  return {
    low: [side(0, Math.min) - reach, side(1, Math.min) - reach, side(2, Math.min) - reach],
    high: [side(0, Math.max) + reach, side(1, Math.max) + reach, side(2, Math.max) + reach],
  }
}

/** An arm, a leg or a neck: round, and thicker at one end. */
export function limb(from: Point, to: Point, thickFrom: number, thickTo = thickFrom): Shape {
  const [ax, ay, az] = from
  const [dx, dy, dz] = [to[0] - ax, to[1] - ay, to[2] - az]
  const length = dx * dx + dy * dy + dz * dz || 1e-9
  return {
    ...around([from, to], Math.max(thickFrom, thickTo)),
    distance: (x, y, z) => {
      const [px, py, pz] = [x - ax, y - ay, z - az]
      const t = Math.max(0, Math.min(1, (px * dx + py * dy + pz * dz) / length))
      const away = size(px - dx * t, py - dy * t, pz - dz * t)
      return away - (thickFrom + (thickTo - thickFrom) * t)
    },
  }
}

/** Several limbs behind each other through the same points: a bent arm or a leg with its foot. */
export function bent(points: readonly (readonly [...Point, thick: number])[]): Shape[] {
  return points.slice(1).map((to, i) => {
    const from = points[i] ?? to
    return limb([from[0], from[1], from[2]], [to[0], to[1], to[2]], from[3], to[3])
  })
}

/** An egg: a head, a chest or a hip. `lean` turns it in the picture, anticlockwise in radians. */
export function egg(middle: Point, [rx, ry, rz]: Point, lean = 0): Shape {
  const [c, s] = [Math.cos(lean), Math.sin(lean)]
  const smallest = Math.min(rx, ry, rz)
  return {
    ...around([middle], Math.max(rx, ry, rz)),
    distance: (x, y, z) => {
      const [px, py, pz] = [x - middle[0], y - middle[1], z - middle[2]]
      const [u, v] = [px * c + py * s, py * c - px * s]
      const stretched = size(u / rx, v / ry, pz / rz)
      const slope = size(u / (rx * rx), v / (ry * ry), pz / (rz * rz))
      // Divided by its own slope, the value is close to real metres near the surface.
      return slope < 1e-6 ? -smallest : (stretched * (stretched - 1)) / slope
    },
  }
}

/** A board with rounded edges: cloth, a block or a sheet of metal. */
export function board(middle: Point, [hx, hy, hz]: Point, round: number, lean = 0): Shape {
  const [c, s] = [Math.cos(lean), Math.sin(lean)]
  return {
    ...around([middle], size(hx, hy, hz)),
    distance: (x, y, z) => {
      const [px, py] = [x - middle[0], y - middle[1]]
      const qx = Math.abs(px * c + py * s) - hx + round
      const qy = Math.abs(py * c - px * s) - hy + round
      const qz = Math.abs(z - middle[2]) - hz + round
      return (
        size(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) +
        Math.min(Math.max(qx, qy, qz), 0) -
        round
      )
    },
  }
}

/** Cloth stretched between three points, for example over both legs of somebody who sits. */
export function sheet(a: Point, b: Point, c: Point, thick: number): Shape {
  const edges = [limb(a, b, thick), limb(b, c, thick), limb(c, a, thick)]
  const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]
  const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]
  const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]
  const area = size(nx, ny, nz) || 1e-9
  return {
    ...around([a, b, c], thick),
    distance: (x, y, z) => {
      const [px, py, pz] = [x - a[0], y - a[1], z - a[2]]
      // The shares of the corners b and c. Inside the triangle both are positive and together below 1.
      const shareB =
        (nx * (py * vz - pz * vy) + ny * (pz * vx - px * vz) + nz * (px * vy - py * vx)) / area ** 2
      const shareC =
        (nx * (uy * pz - uz * py) + ny * (uz * px - ux * pz) + nz * (ux * py - uy * px)) / area ** 2
      if (shareB >= 0 && shareC >= 0 && shareB + shareC <= 1)
        return Math.abs(px * nx + py * ny + pz * nz) / area - thick
      return Math.min(...edges.map((edge) => edge.distance(x, y, z)))
    },
  }
}

/** A robe or a skirt: a round body between two heights, with folds around it. */
export function robe(
  from: Point,
  to: Point,
  thickFrom: number,
  thickTo: number,
  folds: { readonly count: number; readonly deep: number },
): Shape {
  const body = limb(from, to, thickFrom, thickTo)
  return {
    ...body,
    distance: (x, y, z) => {
      const height = (y - from[1]) / (to[1] - from[1] || 1e-9)
      const [cx, cz] = [from[0] + (to[0] - from[0]) * height, from[2] + (to[2] - from[2]) * height]
      const turn = Math.atan2(z - cz, x - cx)
      return body.distance(x, y, z) + (Math.cos(turn * folds.count) * 0.5 + 0.5) * folds.deep
    },
  }
}

/** The same shapes in another place and size, for example a figure that stands on a plinth. */
export const moved = (shapes: readonly Shape[], [right, up, out]: Point, scale = 1): Shape[] =>
  shapes.map(({ low, high, distance }) => ({
    low: [low[0] * scale + right, low[1] * scale + up, low[2] * scale + out],
    high: [high[0] * scale + right, high[1] * scale + up, high[2] * scale + out],
    distance: (x, y, z) =>
      distance((x - right) / scale, (y - up) / scale, (z - out) / scale) * scale,
  }))
