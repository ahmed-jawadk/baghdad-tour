/** What the old mosques of the centre are made of. They share it, so that they look like one city. */
import { brick, carved, smooth, tiles } from './stuff.ts'

export const TURQUOISE = '#2f9c98'
export const BRICK = brick('#c0a070', 0.3)
export const EDGE = brick('#cfb384', 0.62)
export const SHADE = smooth('#8d6f47')
export const RELIEF = carved('#b99a69', 0.55)
export const ROOF = smooth('#bfa983')
export const PLASTER = smooth('#cdbb98')
export const WOOD = smooth('#744a2b')
export const IRON = smooth('#34322e')
export const SILVER = smooth('#a9abaa')
export const GLAZED = tiles('plain', TURQUOISE, 1)
export const NAVY = tiles('plain', '#27397c', 1)
export const FLOWERS = tiles('flowers', '#2b6f98', 0.9)
export const BORDER = tiles('border', TURQUOISE, 0.6)
export const YELLOW = tiles('garden', '#d9ac3f', 0.6)
export const CAP = tiles('plain', '#379f92', 1)
