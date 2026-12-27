import type { Corner, Detail, MeshWriter, Rgb, Surface } from './mesh-writer.ts'

/** Height above the foot and radius, both in metres. */
export type Ring = readonly [height: number, radius: number]

export interface Turned {
  /** The middle of the foot in world metres. */
  readonly x: number
  readonly y: number
  readonly up: number
  readonly sides: number
  readonly colour: Rgb
  readonly surface?: Surface
}

const NOTHING: Detail = [0, 0, 0, 0]

/**
 * Builds something round from its outline, like wood on a lathe: columns, planters, lamps and tea pots.
 * The outline runs from the bottom to the top. Two rings with the same height make a flat step.
 */
export function addTurned(
  mesh: MeshWriter,
  outline: readonly Ring[],
  { x, y, up, sides, colour, surface = 'concrete' }: Turned,
): void {
  let last: number[] = []
  outline.forEach(([height, radius], ring) => {
    const [low, thick] = outline[ring - 1] ?? [height, radius]
    const [high, thin] = outline[ring + 1] ?? [height, radius]
    const rise = high - low
    const narrower = thick - thin
    const slant = Math.hypot(rise, narrower) || 1
    const corners = Array.from({ length: sides }, (_, i) => {
      const angle = (i / sides) * Math.PI * 2
      const [c, s] = [Math.cos(angle), Math.sin(angle)]
      const normal: Corner = [(c * rise) / slant, (s * rise) / slant, narrower / slant]
      return mesh.corner(
        [x + c * radius, y + s * radius, up + height],
        normal,
        colour,
        surface,
        NOTHING,
      )
    })
    if (last.length > 0)
      corners.forEach((corner, i) => {
        const next = (i + 1) % sides
        const [a, b, c] = [last[i], last[next], corners[next]] as [number, number, number]
        mesh.triangle(a, b, c)
        mesh.triangle(a, c, corner)
      })
    last = corners
  })
}
