/** Paints all shop signs once, when the game starts. The browser joins and shapes the Arabic letters correctly. */
import ruqaa from '@fontsource/aref-ruqaa/files/aref-ruqaa-arabic-700-normal.woff2?url'
import plain from '@fontsource/changa/files/changa-arabic-700-normal.woff2?url'
import bold from '@fontsource/lalezar/files/lalezar-arabic-400-normal.woff2?url'
import kufi from '@fontsource/reem-kufi/files/reem-kufi-arabic-700-normal.woff2?url'
import { BADGES, LETTERING, SIGNS, type Sign, type SignHand } from '@/content/shop-signs.ts'
import { VEHICLE_SIGNS, type VehicleSign } from '@/content/vehicle-signs.ts'
import {
  BADGE_COLUMNS,
  BADGE_TOP,
  SHEET,
  SIGN_COLUMNS,
  VEHICLE_PLACES,
} from '@/engine/city/look/sign-layout.ts'
import { messageOf } from './unpack.ts'

const FONTS: Readonly<Record<SignHand, string>> = { ruqaa, bold, kufi, plain }
/** The same size looks larger in one font than in another. */
const SCALE: Readonly<Record<SignHand, number>> = { ruqaa: 1, bold: 1.02, kufi: 0.92, plain: 0.8 }
/** The writing goes into the red part of the picture, and everything around it into the green part. */
const WRITING = '#f00'
const AROUND = '#0f0'

type Brush = OffscreenCanvasRenderingContext2D

/** Writes in the middle of a place, smaller when the words are too long. */
function write(
  brush: Brush,
  text: string,
  hand: SignHand,
  { x, y, size, most }: { x: number; y: number; size: number; most: number },
): number {
  const sized = (pixels: number): string => `${pixels * SCALE[hand]}px sign-${hand}, sans-serif`
  brush.font = sized(size)
  const wide = brush.measureText(text).width
  if (wide > most) brush.font = sized((size * most) / wide)
  const { actualBoundingBoxAscent: up, actualBoundingBoxDescent: down } = brush.measureText(text)
  brush.fillText(text, x, y + (up - down) / 2)
  return Math.min(wide, most)
}

function paintSign(brush: Brush, { name, line, hand }: Sign, left: number, top: number): void {
  const { width, height } = SHEET.sign
  const middle = left + width / 2
  brush.fillStyle = AROUND
  brush.strokeStyle = AROUND
  brush.lineWidth = 3
  brush.strokeRect(left + 9, top + 8, width - 18, height - 16)
  write(brush, line, 'plain', { x: middle, y: top + 75, size: 22, most: width * 0.7 })
  brush.fillStyle = WRITING
  const wide = write(brush, name, hand, { x: middle, y: top + 39, size: 57, most: width * 0.76 })
  brush.fillStyle = AROUND
  for (const side of [-1, 1]) {
    const x = middle + side * (wide / 2 + 28)
    if (Math.abs(x - middle) > width / 2 - 24) continue
    brush.beginPath()
    for (const [dx, dy] of [
      [0, -9],
      [7, 0],
      [0, 9],
      [-7, 0],
    ] as const)
      brush.lineTo(x + dx, top + 41 + dy)
    brush.fill()
  }
}

function paintBadge(brush: Brush, word: string, left: number, top: number): void {
  const size = SHEET.badge
  brush.strokeStyle = AROUND
  brush.lineWidth = 7
  brush.strokeRect(left + 16, top + 16, size - 32, size - 32)
  brush.fillStyle = WRITING
  const place = { x: left + size / 2, y: top + size / 2, size: 104, most: size * 0.74 }
  write(brush, word, 'bold', place)
}

async function paint(): Promise<Uint8Array<ArrayBuffer>> {
  // In a worker, fonts belong to the worker itself and not to a document.
  const { fonts } = self as unknown as { fonts: FontFaceSet }
  await Promise.all(
    Object.entries(FONTS).map(async ([hand, url]) =>
      fonts.add(await new FontFace(`sign-${hand}`, `url(${url})`).load()),
    ),
  )
  const brush = new OffscreenCanvas(SHEET.width, SHEET.height).getContext('2d', {
    willReadFrequently: true,
  })
  if (!brush) throw new Error('this browser cannot paint in the background')
  brush.textAlign = 'center'
  brush.direction = 'rtl'
  // Where writing and frame meet, both must stay.
  brush.globalCompositeOperation = 'lighter'
  const { width, height } = SHEET.sign
  const corner = (i: number): [left: number, top: number] => [
    (i % SIGN_COLUMNS) * width,
    Math.floor(i / SIGN_COLUMNS) * height,
  ]
  SIGNS.forEach((sign, i) => paintSign(brush, sign, ...corner(i)))
  LETTERING.forEach(({ text, hand }, i) => {
    const [left, top] = corner(SIGNS.length + i)
    brush.fillStyle = WRITING
    write(brush, text, hand, {
      ...{ x: left + width / 2, y: top + height / 2, size: 74, most: width * 0.94 },
    })
  })
  BADGES.forEach((word, i) => {
    const [column, row] = [i % BADGE_COLUMNS, Math.floor(i / BADGE_COLUMNS)]
    paintBadge(brush, word, column * SHEET.badge, BADGE_TOP + row * SHEET.badge)
  })
  for (const [name, { left, top, width, height }] of Object.entries(VEHICLE_PLACES)) {
    const { text, hand } = VEHICLE_SIGNS[name as VehicleSign]
    const place = { x: left + width / 2, y: top + height / 2, size: 74, most: width - 16 }
    write(brush, text, hand, place)
  }
  const { data } = brush.getImageData(0, 0, SHEET.width, SHEET.height)
  const count = SHEET.width * SHEET.height
  const pixels = new Uint8Array(count * 2)
  for (let i = 0; i < count; i++) {
    pixels[i * 2] = data[i * 4] ?? 0
    pixels[i * 2 + 1] = data[i * 4 + 1] ?? 0
  }
  return pixels
}

paint().then(
  (pixels) => self.postMessage(pixels, { transfer: [pixels.buffer] }),
  (error: unknown) => self.postMessage(messageOf(error)),
)
