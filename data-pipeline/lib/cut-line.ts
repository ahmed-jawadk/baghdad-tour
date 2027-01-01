/** A piece of road with the ids that join it to other roads, one for every point. */
export interface NamedLine {
  readonly refs: readonly string[]
  readonly points: readonly (readonly [x: number, y: number])[]
}

/** Cuts a line `along` metres from its start. Both pieces get the same new point, so they stay joined there. */
export function cutLine(
  { refs, points }: NamedLine,
  along: number,
  ref: string,
): [NamedLine, NamedLine] {
  let passed = 0
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]]
    if (!a || !b) break
    const length = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (along > passed && along < passed + length) {
      const share = (along - passed) / length
      const cut = [a[0] + (b[0] - a[0]) * share, a[1] + (b[1] - a[1]) * share] as const
      return [
        { refs: [...refs.slice(0, i), ref], points: [...points.slice(0, i), cut] },
        { refs: [ref, ...refs.slice(i)], points: [cut, ...points.slice(i)] },
      ]
    }
    passed += length
  }
  throw new Error(`There is no place to cut a line of ${passed.toFixed(0)} m at ${along} m`)
}
