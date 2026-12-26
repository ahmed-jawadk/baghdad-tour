import type { CityRequest, CityResponse } from '@/workers/city.worker.ts'

/** Each worker gets one job to do and one waiting, so it never stands still and new wishes come first. */
const JOBS_PER_WORKER = 2

/** Shares the work of downloading and building the city between a few background threads. */
export class CityLoader {
  private readonly workers: { readonly thread: Worker; jobs: number }[]
  private readonly pending = new Set<string>()
  private readonly failed = new Set<string>()

  constructor(count: number, receive: (response: CityResponse) => void) {
    this.workers = Array.from({ length: count }, () => {
      const thread = new Worker(new URL('../../workers/city.worker.ts', import.meta.url), {
        type: 'module',
      })
      const worker = { thread, jobs: 0 }
      thread.addEventListener('message', ({ data }: MessageEvent<CityResponse>) => {
        worker.jobs--
        this.pending.delete(data.key)
        if (data.kind === 'error') {
          this.failed.add(data.key)
          console.error(`${data.key} failed: ${data.error}`)
        }
        receive(data)
      })
      return worker
    })
  }

  get idle(): boolean {
    return this.pending.size === 0
  }

  /** Returns false when every worker is busy. Ask again later, because by then something else may matter more. */
  request(job: CityRequest): boolean {
    if (this.pending.has(job.key) || this.failed.has(job.key)) return true
    const worker = this.workers.reduce((best, w) => (w.jobs < best.jobs ? w : best))
    if (worker.jobs >= JOBS_PER_WORKER) return false
    worker.jobs++
    this.pending.add(job.key)
    worker.thread.postMessage(job)
    return true
  }

  dispose(): void {
    this.workers.forEach(({ thread }) => thread.terminate())
  }
}
