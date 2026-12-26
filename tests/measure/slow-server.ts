import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'

export interface SlowServer {
  readonly url: string
  /** Bytes sent to the browser, including headers. */
  readonly bytes: () => number
  /** Bits per second, or Infinity. */
  limit: number
  close(): void
}

const PIECE = 16_384

/**
 * Stands between the browser and the game like a normal home connection.
 * Chrome's own limit does not reach downloads in workers, and nearly everything here is downloaded in workers.
 */
export async function slowServer(
  target: string,
  limit: number,
  delay: number,
): Promise<SlowServer> {
  let sent = 0
  /** All downloads share one line, so each piece waits for the one before it. */
  let free = 0
  const server: Server = createServer((request, response) => {
    void (async () => {
      const answer = await fetch(target + (request.url ?? '/'))
      const body = Buffer.from(await answer.arrayBuffer())
      const headers = Object.fromEntries(
        [...answer.headers].filter(
          ([name]) =>
            !/^(content-encoding|transfer-encoding|connection|content-length)$/.test(name),
        ),
      )
      await new Promise((resolve) => setTimeout(resolve, self.limit === Infinity ? 1 : delay))
      response.writeHead(answer.status, headers)
      sent += 300
      for (let from = 0; from < body.length; from += PIECE) {
        const piece = body.subarray(from, from + PIECE)
        const now = performance.now()
        free = Math.max(free, now) + (piece.length * 8000) / self.limit
        if (free - now > 2) await new Promise((resolve) => setTimeout(resolve, free - now))
        sent += piece.length
        response.write(piece)
      }
      response.end()
    })().catch(() => response.destroy())
  })
  await new Promise<void>((resolve) => server.listen(0, 'localhost', resolve))
  const self: SlowServer = {
    url: `http://localhost:${(server.address() as AddressInfo).port}`,
    bytes: () => sent,
    limit,
    close: () => server.close(),
  }
  return self
}
