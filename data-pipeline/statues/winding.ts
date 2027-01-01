/**
 * Answers one question about a surface: is this point inside? It adds up how much of the view every triangle covers.
 * Inside, the surface is all around you. This also works for bodies with holes and for an arm that touches a chest,
 * where simpler methods fail. Far groups of triangles count as one.
 */
export class Winding {
  private readonly corners: Float64Array
  private readonly triangles: Uint32Array
  private readonly order: Uint32Array
  /** Per box: middle, radius, and its area as an arrow. */
  private readonly boxes: Float64Array
  /** Per box: first triangle, count, left child, right child. */
  private readonly tree: Int32Array
  private used = 0

  constructor(corners: Float64Array, triangles: Uint32Array) {
    this.corners = corners
    this.triangles = triangles
    const count = triangles.length / 3
    this.order = Uint32Array.from({ length: count }, (_, i) => i)
    const nodes = Math.max(1, Math.ceil(count / 4) * 4)
    this.boxes = new Float64Array(nodes * 7)
    this.tree = new Int32Array(nodes * 4)
    this.middles = new Float64Array(count * 3)
    for (let t = 0; t < count; t++)
      for (let axis = 0; axis < 3; axis++)
        this.middles[t * 3 + axis] =
          (this.coord(t, 0, axis) + this.coord(t, 1, axis) + this.coord(t, 2, axis)) / 3
    this.split(0, count)
  }

  private readonly middles: Float64Array

  private coord(triangle: number, corner: number, axis: number): number {
    return this.corners[(this.triangles[triangle * 3 + corner] ?? 0) * 3 + axis] ?? 0
  }

  private split(from: number, count: number): number {
    const node = this.used++
    const [low, high] = [
      [1e9, 1e9, 1e9],
      [-1e9, -1e9, -1e9],
    ]
    const arrow = [0, 0, 0]
    const middle = [0, 0, 0]
    let total = 0
    for (let i = from; i < from + count; i++) {
      const t = this.order[i] ?? 0
      const p = [0, 1, 2].map((c) => [0, 1, 2].map((axis) => this.coord(t, c, axis))) as number[][]
      const [a = [], b = [], c = []] = p
      const u = [0, 1, 2].map((k) => (b[k] ?? 0) - (a[k] ?? 0))
      const v = [0, 1, 2].map((k) => (c[k] ?? 0) - (a[k] ?? 0))
      const n = [0, 1, 2].map(
        (k) =>
          ((u[(k + 1) % 3] ?? 0) * (v[(k + 2) % 3] ?? 0) -
            (u[(k + 2) % 3] ?? 0) * (v[(k + 1) % 3] ?? 0)) /
          2,
      )
      const area = Math.hypot(...n)
      total += area
      for (let k = 0; k < 3; k++) {
        arrow[k] = (arrow[k] ?? 0) + (n[k] ?? 0)
        middle[k] = (middle[k] ?? 0) + (this.middles[t * 3 + k] ?? 0) * area
        for (const q of p) {
          low[k] = Math.min(low[k] ?? 0, q[k] ?? 0)
          high[k] = Math.max(high[k] ?? 0, q[k] ?? 0)
        }
      }
    }
    for (let k = 0; k < 3; k++) middle[k] = (middle[k] ?? 0) / (total || 1)
    const radius = Math.hypot(
      ...[0, 1, 2].map((k) =>
        Math.max((high[k] ?? 0) - (middle[k] ?? 0), (middle[k] ?? 0) - (low[k] ?? 0)),
      ),
    )
    this.boxes.set([...middle, radius, ...arrow], node * 7)
    this.tree.set([from, count, -1, -1], node * 4)
    if (count > 8) {
      const size = [0, 1, 2].map((k) => (high[k] ?? 0) - (low[k] ?? 0))
      const axis = size.indexOf(Math.max(...size))
      const part = this.order.subarray(from, from + count)
      part.sort((a, b) => (this.middles[a * 3 + axis] ?? 0) - (this.middles[b * 3 + axis] ?? 0))
      const half = count >> 1
      const left = this.split(from, half)
      const right = this.split(from + half, count - half)
      this.tree.set([from, count, left, right], node * 4)
    }
    return node
  }

  private readonly stack = new Int32Array(256)

  /** About 1 inside and 0 outside. */
  at(x: number, y: number, z: number): number {
    const { boxes, tree, stack } = this
    let sum = 0
    let open = 1
    stack[0] = 0
    while (open > 0) {
      const node = stack[--open] ?? 0
      const b = node * 7
      const dx = (boxes[b] ?? 0) - x
      const dy = (boxes[b + 1] ?? 0) - y
      const dz = (boxes[b + 2] ?? 0) - z
      const far = dx * dx + dy * dy + dz * dz
      const reach = (boxes[b + 3] ?? 0) * 2.2
      const left = tree[node * 4 + 2] ?? -1
      if (far > reach * reach) {
        sum +=
          (dx * (boxes[b + 4] ?? 0) + dy * (boxes[b + 5] ?? 0) + dz * (boxes[b + 6] ?? 0)) /
          (far * Math.sqrt(far))
      } else if (left >= 0) {
        stack[open++] = left
        stack[open++] = tree[node * 4 + 3] ?? 0
      } else {
        const first = tree[node * 4] ?? 0
        const last = first + (tree[node * 4 + 1] ?? 0)
        for (let i = first; i < last; i++) sum += this.view(this.order[i] ?? 0, x, y, z)
      }
    }
    return sum / (4 * Math.PI)
  }

  /** How much of the view one triangle covers. */
  private view(t: number, x: number, y: number, z: number): number {
    const ax = this.coord(t, 0, 0) - x
    const ay = this.coord(t, 0, 1) - y
    const az = this.coord(t, 0, 2) - z
    const bx = this.coord(t, 1, 0) - x
    const by = this.coord(t, 1, 1) - y
    const bz = this.coord(t, 1, 2) - z
    const cx = this.coord(t, 2, 0) - x
    const cy = this.coord(t, 2, 1) - y
    const cz = this.coord(t, 2, 2) - z
    const a = Math.sqrt(ax * ax + ay * ay + az * az)
    const b = Math.sqrt(bx * bx + by * by + bz * bz)
    const c = Math.sqrt(cx * cx + cy * cy + cz * cz)
    const volume = ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx)
    const rest =
      a * b * c +
      (ax * bx + ay * by + az * bz) * c +
      (bx * cx + by * cy + bz * cz) * a +
      (cx * ax + cy * ay + cz * az) * b
    return 2 * Math.atan2(volume, rest)
  }
}
