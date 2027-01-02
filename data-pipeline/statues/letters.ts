/**
 * Draws the writing of a statue once and saves it as a small picture, because the clay can't read fonts:
 *   node data-pipeline/statues/letters.ts
 * It needs Chrome, which joins Arabic letters correctly. The finished file is in git, so nobody else has to run this.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'
import { log } from '../lib/log.ts'
import { LETTERS_FILE, type Letters } from './relief.ts'

/** The verse on the book of المتنبي, in its two halves as on the real one. */
const LINES = ['أنا الذي نظر الأعمى إلى أدبي', 'وأسمعت كلماتي من به صمم']
const FONT = '@fontsource/reem-kufi/files/reem-kufi-arabic-700-normal.woff2'
const SIZE = { wide: 720, high: 96 } as const

const font = readFileSync(
  fileURLToPath(new URL(`../../node_modules/${FONT}`, import.meta.url)),
).toString('base64')
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage()
const lines = await page.evaluate(
  async ({ texts, source, wide, high }) => {
    const face = new FontFace('Letters', `url(data:font/woff2;base64,${source})`)
    document.fonts.add(await face.load())
    return texts.map((text) => {
      const canvas = Object.assign(document.createElement('canvas'), { width: wide, height: high })
      const paper = canvas.getContext('2d', { willReadFrequently: true })
      if (!paper) throw new Error('No canvas')
      paper.direction = 'rtl'
      paper.font = '100px Letters'
      const { actualBoundingBoxAscent: up, actualBoundingBoxDescent: down } =
        paper.measureText(text)
      // Every line fills its picture, so the sculptor decides its size.
      const size = (100 * (high - 4)) / (up + down)
      paper.font = `${size}px Letters`
      const own = paper.measureText(text)
      const long = own.actualBoundingBoxLeft + own.actualBoundingBoxRight
      paper.setTransform((wide - 4) / long, 0, 0, 1, 0, 0)
      const left = (2 * long) / (wide - 4)
      paper.fillText(text, left + own.actualBoundingBoxLeft, 2 + (up * size) / 100)
      const { data } = paper.getImageData(0, 0, wide, high)
      return Array.from({ length: high }, (_, row) =>
        // One row as lengths: empty, letter, empty, letter and so on.
        Array.from({ length: wide }, (__, i) => (data[(row * wide + i) * 4 + 3] ?? 0) > 127).reduce<
          number[]
        >(
          (runs, ink) => {
            if (ink !== (runs.length % 2 === 0)) runs.push(0)
            runs[runs.length - 1] = (runs.at(-1) ?? 0) + 1
            return runs
          },
          [0],
        ),
      )
    })
  },
  { texts: LINES, source: font, ...SIZE },
)
await browser.close()
const letters: Letters = { ...SIZE, lines }
writeFileSync(LETTERS_FILE, `${JSON.stringify(letters)}\n`)
log(`${LINES.length} lines of writing`)
