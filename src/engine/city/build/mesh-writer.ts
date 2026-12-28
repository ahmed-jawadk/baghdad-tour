/** What a piece of surface is made of. The shaders draw each one differently. */
export const SURFACES = [
  'plain',
  'roof',
  'house',
  /** Brick with arched windows, and the upper floors of Al-Rashid Street. */
  'old',
  'arcade',
  'shanasheel',
  /** A wooden ceiling, seen from below. */
  'beams',
  /** Plaster between dark iron beams, seen from below: the ceilings and balconies of Al-Rashid Street. */
  'joists',
  'shop',
  'office',
  'industrial',
  'concrete',
  'grass',
  'grove',
  'field',
  'plaza',
  'sport',
  'pond',
  'pavement',
  'kerb',
  'asphalt',
  'street',
  'dirt',
  /** Small stones on a promenade with smooth strips along the kerbs, the slabs beside it, and tram rails. */
  'setts',
  'slabs',
  'rail',
  /** Shines by itself: lamps. */
  'glow',
  /** Polished metal that mirrors the sky. */
  'metal',
  /** Only on the famous places. See look/ornament.ts. */
  'tile',
  'carved',
  'bronze',
  'clock',
] as const
export type Surface = (typeof SURFACES)[number]
export const surfaceCode = (surface: Surface): number => SURFACES.indexOf(surface)

/** Plain lists of numbers that a worker can hand over without copying and a graphics card can use directly. */
export interface MeshData {
  readonly position: Float32Array<ArrayBuffer>
  readonly normal: Int8Array<ArrayBuffer>
  /** Red, green, blue and the surface code. */
  readonly colour: Uint8Array<ArrayBuffer>
  /** Four numbers that tell the shader where on a wall, roof or road a point is. */
  readonly detail: Float32Array<ArrayBuffer>
  readonly index: Uint32Array<ArrayBuffer>
}

/** World metres: x to the east, y to the north, up. */
export type Corner = readonly [x: number, y: number, up: number]
export type Detail = readonly [number, number, number, number]
export type Rgb = readonly [number, number, number]

const cache = new Map<string, Rgb>()
export function rgb(hex: string): Rgb {
  let found = cache.get(hex)
  if (!found) {
    found = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as unknown as Rgb
    cache.set(hex, found)
  }
  return found
}

/**
 * Collects corners and triangles. World y points north, but in Three.js the up axis is y and north is −z,
 * so the change happens here and nowhere else.
 */
export class MeshWriter {
  private readonly position: number[] = []
  private readonly normal: number[] = []
  private readonly colour: number[] = []
  private readonly detail: number[] = []
  private readonly index: number[] = []
  private readonly x0: number
  private readonly y0: number

  /** Corners are stored relative to this point, because small numbers are more precise on a graphics card. */
  constructor(x0: number, y0: number) {
    this.x0 = x0
    this.y0 = y0
  }

  get empty(): boolean {
    return this.index.length === 0
  }

  corner(
    [x, y, up]: Corner,
    normal: Corner,
    [red, green, blue]: Rgb,
    surface: Surface,
    detail: Detail,
  ): number {
    this.position.push(x - this.x0, up, this.y0 - y)
    this.normal.push(normal[0] * 127, normal[2] * 127, normal[1] * -127, 0)
    this.colour.push(red, green, blue, surfaceCode(surface))
    // Written out, because spreading a list is slower and this runs a million times.
    this.detail.push(detail[0], detail[1], detail[2], detail[3])
    return this.position.length / 3 - 1
  }

  /** Corners must run anticlockwise when you look at the front. */
  triangle(a: number, b: number, c: number): void {
    this.index.push(a, b, c)
  }

  /** Four corners, anticlockwise when you look at the front. */
  quad(
    corners: readonly [Corner, Corner, Corner, Corner],
    normal: Corner,
    colour: Rgb,
    surface: Surface,
    details: readonly [Detail, Detail, Detail, Detail],
  ): void {
    const [a, b, c, d] = corners.map((corner, i) =>
      this.corner(corner, normal, colour, surface, details[i] as Detail),
    ) as [number, number, number, number]
    this.index.push(a, b, c, a, c, d)
  }

  finish(): MeshData {
    return {
      position: new Float32Array(this.position),
      normal: new Int8Array(this.normal),
      colour: new Uint8Array(this.colour),
      detail: new Float32Array(this.detail),
      index: new Uint32Array(this.index),
    }
  }
}

/** Buffers that can move to another thread instead of being copied. */
export const buffersOf = (mesh: MeshData | null): ArrayBuffer[] =>
  mesh
    ? [
        mesh.position.buffer,
        mesh.normal.buffer,
        mesh.colour.buffer,
        mesh.detail.buffer,
        mesh.index.buffer,
      ]
    : []
