import { DataTexture, RGBAFormat, SRGBColorSpace, UnsignedByteType } from 'three/webgpu'
import { ARRANGEMENTS, GOODS, tradeCode, TRADES } from '@/config/goods.ts'
import { rgb } from '../build/mesh-writer.ts'

const WIDTH = 32
if (TRADES.length + 2 > WIDTH)
  throw new Error('There are more trades than the picture of goods has columns')

/**
 * A tiny picture with one column for every trade, so the shader can look up what a shop sells.
 * Four rows of colours. The see-through part of the first row says how the goods are arranged, and of the second how
 * strong the lamps are.
 */
export function createGoodsPicture(): DataTexture {
  const data = new Uint8Array(WIDTH * 4 * 4)
  for (const trade of TRADES) {
    const { look, colours, light } = GOODS[trade]
    const extra = [ARRANGEMENTS.indexOf(look), Math.round(light * 255), 255, 255]
    colours.forEach((hex, row) =>
      data.set([...rgb(hex), extra[row] ?? 255], (row * WIDTH + tradeCode(trade)) * 4),
    )
  }
  const picture = new DataTexture(data, WIDTH, 4, RGBAFormat, UnsignedByteType)
  picture.colorSpace = SRGBColorSpace
  picture.needsUpdate = true
  return picture
}
