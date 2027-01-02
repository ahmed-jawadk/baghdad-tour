import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RGFormat,
  UnsignedByteType,
} from 'three/webgpu'
import { SHEET } from './sign-layout.ts'

export interface SignSheet {
  /** Red: the name of the shop. Green: the smaller line, the frame and ornaments. */
  readonly picture: DataTexture
  /** Settles when the writing is there. Without it the signs stay empty boards, and the game still works. */
  readonly ready: Promise<void>
}

/** Paints the sheet in the background, because fonts and thousands of letters would stop the picture for a moment. */
export function createSignSheet(): SignSheet {
  const { width, height } = SHEET
  const picture = new DataTexture(
    new Uint8Array(width * height * 2),
    width,
    height,
    RGFormat,
    UnsignedByteType,
  )
  picture.generateMipmaps = true
  picture.minFilter = LinearMipmapLinearFilter
  picture.magFilter = LinearFilter
  picture.anisotropy = 8
  picture.needsUpdate = true
  const ready = new Promise<void>((resolve) => {
    const painter = new Worker(new URL('../../../workers/signs.worker.ts', import.meta.url), {
      type: 'module',
    })
    const finish = (): void => {
      painter.terminate()
      resolve()
    }
    painter.addEventListener(
      'message',
      ({ data }: MessageEvent<Uint8Array<ArrayBuffer> | string>) => {
        if (typeof data === 'string') console.error(`Shop signs stay empty: ${data}`)
        else {
          picture.image.data = data
          picture.needsUpdate = true
        }
        finish()
      },
    )
    painter.addEventListener('error', finish)
  })
  return { picture, ready }
}
