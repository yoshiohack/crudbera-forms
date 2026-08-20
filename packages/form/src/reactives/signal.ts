export class Signal<T> {
  private state: T;
  private readonly listeners = new Set<(value: T) => void>();

  constructor(initial: T) {
    this.state = initial;
  }

  get(): T {
    return this.state;
  }

  set(next: T | ((previous: T) => T)): void {
    const resolved = typeof next === 'function' ? (next as (prev: T) => T)(this.state) : next;
    if (Object.is(this.state, resolved)) {
      return;
    }
    this.state = resolved;
    for (const listener of this.listeners) {
      listener(resolved);
    }
  }

  subscribe(listener: (value: T) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}
