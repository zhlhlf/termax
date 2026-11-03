export const PTY_WRITE_BATCH_BYTES = 64 * 1024;

export type PtyWriteTarget = {
  write: (data: Uint8Array) => Promise<void>;
};

export class PtyWriteQueue {
  private readonly queue: Uint8Array[] = [];
  private pty: PtyWriteTarget | null = null;
  private flushing = false;
  private disposed = false;
  pendingBytes = 0;

  constructor(private readonly onError: (error: unknown) => void) {}

  attach(pty: PtyWriteTarget): void {
    if (this.disposed) return;
    this.pty = pty;
    void this.flush();
  }

  detach(): void {
    this.pty = null;
  }

  clear(): void {
    this.queue.length = 0;
    this.pendingBytes = 0;
  }

  enqueue(bytes: Uint8Array): boolean {
    if (this.disposed || bytes.byteLength === 0) return false;
    for (
      let offset = 0;
      offset < bytes.byteLength;
      offset += PTY_WRITE_BATCH_BYTES
    ) {
      const chunk = bytes.subarray(offset, offset + PTY_WRITE_BATCH_BYTES);
      this.queue.push(chunk);
      this.pendingBytes += chunk.byteLength;
    }
    void this.flush();
    return true;
  }

  dispose(): void {
    this.disposed = true;
    this.pty = null;
    this.clear();
  }

  private async flush(): Promise<void> {
    if (this.flushing || this.disposed || !this.pty) return;
    this.flushing = true;
    try {
      while (!this.disposed && this.pty && this.queue.length > 0) {
        const pty = this.pty;
        const batch = this.takeBatch();
        try {
          await pty.write(batch);
        } catch (error) {
          this.clear();
          this.onError(error);
          return;
        }
      }
    } finally {
      this.flushing = false;
      if (!this.disposed && this.pty && this.queue.length > 0) {
        queueMicrotask(() => void this.flush());
      }
    }
  }

  private takeBatch(): Uint8Array {
    let length = 0;
    let count = 0;
    while (count < this.queue.length) {
      const nextLength = this.queue[count].byteLength;
      if (count > 0 && length + nextLength > PTY_WRITE_BATCH_BYTES) break;
      length += nextLength;
      count += 1;
      if (length >= PTY_WRITE_BATCH_BYTES) break;
    }

    if (count === 1) {
      const single = this.queue.shift();
      if (!single) return new Uint8Array(0);
      this.pendingBytes -= single.byteLength;
      return single;
    }
    const batch = new Uint8Array(length);
    let offset = 0;
    for (let index = 0; index < count; index += 1) {
      const chunk = this.queue[index];
      batch.set(chunk, offset);
      offset += chunk.byteLength;
    }
    this.queue.splice(0, count);
    this.pendingBytes -= length;
    return batch;
  }
}
