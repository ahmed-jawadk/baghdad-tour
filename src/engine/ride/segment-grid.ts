/** Lines with a few numbers each, sorted into squares so that the ones near a point are found at once. */
export interface SegmentGrid {
  /** `stride` numbers for each line. The first four are always its two ends: x0, y0, x1, y1. */
  readonly items: Float32Array<ArrayBuffer>
  readonly stride: number
  /** Metres from one side of a square to the other. */
  readonly cell: number
  readonly west: number
  readonly south: number
  readonly columns: number
  readonly rows: number
  /** Where the list of each square starts in `lines`, plus one last entry for the end. */
  readonly starts: Uint32Array<ArrayBuffer>
  readonly lines: Uint32Array<ArrayBuffer>
}

const CELL = 16

/** `margin` says how far around a line it still matters. A larger `cell` suits few lines in a large area. */
export function buildGrid(
  items: readonly number[],
  stride: number,
  margin: (item: number) => number,
  cell = CELL,
): SegmentGrid {
  const count = items.length / stride
  const box = (line: number): [number, number, number, number] => {
    const [x0 = 0, y0 = 0, x1 = 0, y1 = 0] = items.slice(line * stride, line * stride + 4)
    const around = margin(line * stride)
    return [
      Math.min(x0, x1) - around,
      Math.min(y0, y1) - around,
      Math.max(x0, x1) + around,
      Math.max(y0, y1) + around,
    ]
  }
  const boxes = Array.from({ length: count }, (_, line) => box(line))
  const west = boxes.reduce((least, b) => Math.min(least, b[0]), Infinity)
  const south = boxes.reduce((least, b) => Math.min(least, b[1]), Infinity)
  const east = boxes.reduce((most, b) => Math.max(most, b[2]), -Infinity)
  const north = boxes.reduce((most, b) => Math.max(most, b[3]), -Infinity)
  const columns = count ? Math.floor((east - west) / cell) + 1 : 0
  const rows = count ? Math.floor((north - south) / cell) + 1 : 0
  const cells: number[][] = Array.from({ length: columns * rows }, () => [])
  boxes.forEach(([x0, y0, x1, y1], line) => {
    for (let row = Math.floor((y0 - south) / cell); row <= (y1 - south) / cell; row++)
      for (let column = Math.floor((x0 - west) / cell); column <= (x1 - west) / cell; column++)
        cells[row * columns + column]?.push(line)
  })
  const starts = new Uint32Array(cells.length + 1)
  cells.forEach((lines, i) => (starts[i + 1] = (starts[i] ?? 0) + lines.length))
  return {
    ...{ stride, cell, west: count ? west : 0, south: count ? south : 0, columns, rows, starts },
    items: new Float32Array(items),
    lines: new Uint32Array(cells.flat()),
  }
}

/** Calls `visit` with the position in `items` of every line that may matter at a point. */
export function visitNear(
  grid: SegmentGrid,
  x: number,
  y: number,
  visit: (item: number) => void,
): void {
  const column = Math.floor((x - grid.west) / grid.cell)
  const row = Math.floor((y - grid.south) / grid.cell)
  if (column < 0 || row < 0 || column >= grid.columns || row >= grid.rows) return
  const cell = row * grid.columns + column
  for (let i = grid.starts[cell] ?? 0; i < (grid.starts[cell + 1] ?? 0); i++)
    visit((grid.lines[i] ?? 0) * grid.stride)
}

export const buffersOfGrid = (grid: SegmentGrid): ArrayBuffer[] => [
  grid.items.buffer,
  grid.starts.buffer,
  grid.lines.buffer,
]
