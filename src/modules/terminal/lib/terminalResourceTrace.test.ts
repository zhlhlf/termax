import { afterEach, expect, it, vi } from "vitest";
import { recordTerminalResources } from "@/modules/terminal/lib/terminalDiagnostics";

vi.mock("@/modules/terminal/lib/pty-bridge", () => ({
  ptyTransportDiagnostics: () => ({}),
}));

afterEach(() => vi.useRealTimers());

it("runs only one explicit recording and automatically releases its timers", () => {
  vi.useFakeTimers();
  expect(vi.getTimerCount()).toBe(0);
  const first = recordTerminalResources();
  expect(first.snapshot()).toHaveLength(1);
  expect(vi.getTimerCount()).toBe(2);
  const second = recordTerminalResources();
  const stoppedFirst = first.snapshot();
  vi.advanceTimersByTime(10 * 60_000);
  expect(vi.getTimerCount()).toBe(0);
  expect(second.snapshot()).toHaveLength(600);
  expect(first.snapshot()).toEqual(stoppedFirst);
  expect(second.stop()).toEqual(second.stop());
});
