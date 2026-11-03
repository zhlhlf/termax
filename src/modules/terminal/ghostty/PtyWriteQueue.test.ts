import { describe, expect, it, vi } from "vitest";
import {
  PTY_WRITE_BATCH_BYTES,
  PtyWriteQueue,
  type PtyWriteTarget,
} from "./PtyWriteQueue";

describe("PtyWriteQueue", () => {
  it("delivers pastes larger than the old pending cap completely and in order", async () => {
    const input = new Uint8Array(2 * 1024 * 1024 + 123);
    for (let index = 0; index < input.byteLength; index += 1) {
      input[index] = index % 251;
    }
    const writes: Uint8Array[] = [];
    const pty: PtyWriteTarget = {
      write: async (bytes) => {
        writes.push(bytes.slice());
      },
    };
    const queue = new PtyWriteQueue(vi.fn());

    expect(queue.enqueue(input)).toBe(true);
    expect(queue.pendingBytes).toBe(input.byteLength);

    queue.attach(pty);
    await waitFor(() => queue.pendingBytes === 0);

    expect(writes.length).toBeGreaterThan(0);
    expect(
      Math.max(...writes.map((bytes) => bytes.byteLength)),
    ).toBeLessThanOrEqual(PTY_WRITE_BATCH_BYTES);
    const delivered = new Uint8Array(
      writes.reduce((total, bytes) => total + bytes.byteLength, 0),
    );
    let offset = 0;
    for (const bytes of writes) {
      delivered.set(bytes, offset);
      offset += bytes.byteLength;
    }
    expect(Buffer.from(delivered).equals(Buffer.from(input))).toBe(true);
    queue.dispose();
  });

  it("rejects input only after disposal", () => {
    const queue = new PtyWriteQueue(vi.fn());
    expect(queue.enqueue(new Uint8Array([1]))).toBe(true);
    queue.dispose();
    expect(queue.enqueue(new Uint8Array([2]))).toBe(false);
  });
});

async function waitFor(predicate: () => boolean): Promise<void> {
  const deadline = Date.now() + 2_000;
  while (!predicate()) {
    if (Date.now() >= deadline) throw new Error("timed out waiting for writes");
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
}
