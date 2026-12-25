/**
 * Bounded FIFO queue with drop-oldest backpressure policy (FRM-002).
 * Prevents unbounded memory growth when frame arrival outpaces analysis.
 */
export class BoundedDropOldestQueue<T> {
  private items: T[] = [];
  private _capacity: number;
  private _droppedCount = 0;
  private _enqueuedCount = 0;

  constructor(capacity: number) {
    this.assertValidCapacity(capacity);
    this._capacity = capacity;
  }

  private assertValidCapacity(capacity: number): void {
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 16) {
      throw new Error(`BoundedDropOldestQueue capacity must be an integer between 1 and 16 (got ${capacity}).`);
    }
  }

  get capacity(): number {
    return this._capacity;
  }

  get size(): number {
    return this.items.length;
  }

  get droppedCount(): number {
    return this._droppedCount;
  }

  get enqueuedCount(): number {
    return this._enqueuedCount;
  }

  get isFull(): boolean {
    return this.items.length >= this._capacity;
  }

  enqueue(item: T, onDrop?: (evicted: T) => void): T | null {
    let evicted: T | null = null;
    if (this.items.length >= this._capacity) {
      evicted = this.items.shift() ?? null;
      if (evicted !== null) {
        this._droppedCount += 1;
        onDrop?.(evicted);
      }
    }
    this.items.push(item);
    this._enqueuedCount += 1;
    return evicted;
  }

  dequeue(): T | null {
    return this.items.shift() ?? null;
  }

  peek(): T | null {
    return this.items.length > 0 ? (this.items[0] ?? null) : null;
  }

  clear(onDrop?: (evicted: T) => void): number {
    const count = this.items.length;
    if (count === 0) return 0;
    const evicted = this.items;
    this.items = [];
    this._droppedCount += count;
    if (onDrop) {
      for (const item of evicted) {
        onDrop(item);
      }
    }
    return count;
  }

  setCapacity(nextCapacity: number, onDrop?: (evicted: T) => void): number {
    this.assertValidCapacity(nextCapacity);
    this._capacity = nextCapacity;
    let trimmed = 0;
    while (this.items.length > this._capacity) {
      const evicted = this.items.shift();
      if (evicted !== undefined) {
        this._droppedCount += 1;
        trimmed += 1;
        onDrop?.(evicted);
      }
    }
    return trimmed;
  }
}
