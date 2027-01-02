/**
 * Sizes and colours of everything on a facade, in metres.
 * The worker places parts with these numbers and the shader draws windows with them, so both must use the same ones.
 */
export const FACADE = {
  floor: 3.4,
  /** Width of one bay: a window with the wall around it, or one shop. */
  bays: { house: 3.6, old: 2.7, arcade: 2.9, shop: 4, office: 3, industrial: 6 },
  /** Metres that windows and shop doors lie behind the wall. */
  recess: 0.28,
} as const

/** Low wall around a flat roof. */
export const PARAPET = { height: 0.9, thickness: 0.22 } as const

/** Al-Rashid Street: the upper floors stand on columns above a covered walk. Sizes are read from photos. */
export const ARCADE = {
  /** Metres between the columns and the shops behind them. */
  depth: 3,
  /** Height of the ceiling above the walk. */
  height: 4.2,
  spacing: 3.7,
  /** Metres between the edge of the building and the middle of a column. */
  edge: 0.42,
  /** The least between a kerb and the middle of a column on a promenade. */
  fromKerb: 0.75,
  radius: 0.27,
  /** The beam that the columns carry. */
  beam: 0.42,
} as const

/** A closed wooden balcony with lattice windows on the first floor of an old house. */
export const SHANASHEEL = {
  /** Share of old houses that have one, on each wall with enough room. */
  share: 0.62,
  narrowest: 2.3,
  widest: 4.6,
  /** How far it stands out over a street, and over a narrow alley. */
  out: { street: 0.95, alley: 0.6 },
  /** Metres that stay free in front of it, so two of them never touch above an alley. */
  free: 1.3,
  below: 0.18,
  height: 3,
} as const

/** The front of a house from the last decades: a wall with a metal gate, and a small garden behind it. */
export const YARD = {
  shallowest: 3.2,
  deepest: 5.4,
  /** A plot keeps at least this much depth and floor area for the house itself. */
  house: { depth: 8.5, area: 75 },
  wall: { lowest: 1.9, highest: 2.5, thickness: 0.22 },
  gate: { width: 3.3, height: 2.25, door: 1.05 },
  post: 0.42,
  /** Share of yards with a garden instead of tiles, with a tree, and of trees that are palms. */
  garden: 0.45,
  tree: 0.62,
  palms: 0.36,
} as const

/** How the houses on Al-Rashid Street look since their restoration. Colours are read from photos of 2025 and 2026. */
export const RASHID = {
  /** Share of houses whose columns carry a bell of leaves, and share of balconies with white bars. */
  leafy: 0.45,
  whiteIron: 0.4,
  columns: ['#e9ddc0', '#e4d6b6', '#ece4d0'],
  pipe: '#3b3c40',
  whitePaint: '#e6e0d0',
  wood: '#6a3f2a',
  /** Plaster between the iron beams below a balcony. */
  vault: '#b7a788',
  /** Light writing on dark boards. */
  signs: [
    { board: '#2c211b', writing: '#efe2c4' },
    { board: '#35241b', writing: '#e6c274' },
    { board: '#232424', writing: '#f1ede2' },
    { board: '#41201b', writing: '#f0dcb0' },
    { board: '#1d2f2e', writing: '#eadfc4' },
  ] as readonly SignPaint[],
} as const

export const BALCONY = { depth: 1, rail: 0.95, slab: 0.14 } as const

/** A sign above a shop, and a small one that stands out from the wall. */
export const SIGN = {
  height: 0.78,
  /** Width compared to height, as on the sign sheet. */
  shape: 512 / 96,
  bottom: 2.78,
  depth: 0.12,
  /** Share of shops with a small sign, its size and the height of its lower edge. */
  small: { share: 0.3, size: 0.95, bottom: 3.75 },
} as const

/** Board and writing of a painted sign. */
export interface SignPaint {
  readonly board: string
  readonly writing: string
}
export const SIGN_PAINTS: readonly SignPaint[] = [
  { board: '#7d231d', writing: '#fbeccb' },
  { board: '#12504d', writing: '#fff6e0' },
  { board: '#1d3c66', writing: '#fff8e8' },
  { board: '#f0e6d0', writing: '#8c1f1a' },
  { board: '#e8b63a', writing: '#3a1d12' },
  { board: '#26231f', writing: '#e9c56b' },
  { board: '#efe9dc', writing: '#1c3f6b' },
  { board: '#28583a', writing: '#fdf3d3' },
  { board: '#5a3a24', writing: '#f3dfb2' },
]

export const AWNING_COLOURS = [
  '#8c3b2e',
  '#2f6b5f',
  '#3f5f86',
  '#b98b3c',
  '#d9cbb0',
  '#74513a',
] as const
export const GATE_COLOURS = [
  '#2d2a28',
  '#4a2c20',
  '#24443b',
  '#3c4f63',
  '#6b2c24',
  '#7d7567',
] as const
export const WOOD_COLOURS = [
  '#6b4a2f',
  '#7a5a3c',
  '#5a3f2b',
  '#86694a',
  '#94826a',
  '#7f7464',
] as const
export const IRON_COLOUR = '#2e2c2a'
export const LAMP_COLOUR = '#ffc979'
export const TANK_COLOURS = [
  '#ddd8cc',
  '#cfc9bd',
  '#9aa9ad',
  '#b7b3a8',
  '#6f8796',
  '#e4e0d6',
] as const
export const UNIT_COLOUR = '#d6d2c6'
