/** Downloads one of our packed files. Every worker uses it. */
export async function download(url: string): Promise<Uint8Array<ArrayBuffer>> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const unpacked = (await response.blob()).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Uint8Array(await new Response(unpacked).arrayBuffer())
}

export const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error)
