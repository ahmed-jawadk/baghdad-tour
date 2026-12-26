export type Listener<T> = (value: T) => void

/** A small typed event bus. The engine talks to the interface only through one of these. */
export class EventBus<Events extends object> {
  private readonly listeners = new Map<keyof Events, Set<Listener<never>>>()

  /** Returns a function that stops listening. */
  on<K extends keyof Events>(name: K, listener: Listener<Events[K]>): () => void {
    const group = this.listeners.get(name) ?? new Set()
    group.add(listener as Listener<never>)
    this.listeners.set(name, group)
    return () => group.delete(listener as Listener<never>)
  }

  emit<K extends keyof Events>(name: K, value: Events[K]): void {
    this.listeners.get(name)?.forEach((listener) => (listener as Listener<Events[K]>)(value))
  }

  clear(): void {
    this.listeners.clear()
  }
}
