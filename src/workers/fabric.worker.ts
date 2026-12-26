/** Turns the coverage numbers of the whole city into one picture for looking from very high. */
import { COLOURS, ROOF_COLOURS } from '@/config/map.ts'
import { seededRandom } from '@/shared/random.ts'
import { FABRIC_FULL, type Fabric } from '@/shared/world.ts'

export interface FabricRequest {
  readonly url: string
  readonly fabric: Fabric
}
export type FabricResponse = { readonly picture: ImageBitmap } | { readonly error: string }

const rgb = (hex: string): number[] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
/** From this high, streets, yards and shadows melt together. */
const BETWEEN = rgb(COLOURS.street)

async function paint({ url, fabric }: FabricRequest): Promise<FabricResponse> {
  try {
    const response = await fetch(url)
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const unpacked = (await response.blob()).stream().pipeThrough(new DecompressionStream('gzip'))
    const cover = new Uint8Array(await new Response(unpacked).arrayBuffer())
    const { columns, rows } = fabric
    const image = new ImageData(columns, rows)
    const random = seededRandom(1)
    const roofs = ROOF_COLOURS.map(rgb)
    cover.forEach((value, i) => {
      if (value === 0) return
      const roof = roofs[Math.floor(random() * roofs.length)] ?? BETWEEN
      const share = value / FABRIC_FULL
      roof.forEach((channel, c) => {
        image.data[i * 4 + c] = channel * share + (BETWEEN[c] ?? 0) * (1 - share)
      })
      image.data[i * 4 + 3] = 255 * Math.min(1, share * 2)
    })
    return { picture: await createImageBitmap(image) }
  } catch (error) {
    return { error: error instanceof Error ? error.message : String(error) }
  }
}

self.addEventListener('message', (event: MessageEvent<FabricRequest>) => {
  void paint(event.data).then((response) =>
    self.postMessage(response, 'picture' in response ? { transfer: [response.picture] } : {}),
  )
})
