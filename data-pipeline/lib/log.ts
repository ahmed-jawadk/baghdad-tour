const started = performance.now()

export function log(message: string): void {
  console.log(`${((performance.now() - started) / 1000).toFixed(1).padStart(6)}s  ${message}`)
}
