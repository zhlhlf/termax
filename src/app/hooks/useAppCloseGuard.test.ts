import { describe, expect, it } from "vitest";
import { canOptOutOfAppClosePrompt } from "./useAppCloseGuard";

describe("canOptOutOfAppClosePrompt", () => {
  it("offers the opt-out when a running process is the blocker", () => {
    expect(canOptOutOfAppClosePrompt({ busyTerminal: true })).toBe(true);
  });

  it("does not offer the opt-out without a running process", () => {
    expect(canOptOutOfAppClosePrompt({ busyTerminal: false })).toBe(false);
  });
});
