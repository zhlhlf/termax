import { describe, expect, it } from "vitest";
import { applyCloseTabsPlan, planCloseTabsToRight, type Tab } from "./useTabs";

function terminal(id: number, leafId: number, spaceId = "a"): Tab {
  return {
    id,
    kind: "terminal",
    spaceId,
    title: "shell",
    paneTree: { kind: "leaf", id: leafId },
    activeLeafId: leafId,
  };
}

describe("applyCloseTabsPlan", () => {
  it("closes exactly the planned tabs and returns terminal leaves to dispose", () => {
    const tabs = [
      terminal(1, 10),
      terminal(2, 20),
      terminal(3, 30),
      terminal(4, 40),
    ];
    const result = applyCloseTabsPlan(tabs, 1, {
      closeIds: [2, 3],
      nextActiveId: 1,
    });

    expect(result?.tabs.map((tab) => tab.id)).toEqual([1, 4]);
    expect(result?.closeIds).toEqual([2, 3]);
    expect(result?.disposeLeafIds).toEqual([20, 30]);
    expect(result?.nextActiveId).toBe(1);
  });

  it("does not sweep in a tab added after the close range was planned", () => {
    const original = [terminal(1, 10), terminal(2, 20), terminal(3, 30)];
    const plan = planCloseTabsToRight(original, 1, 1);
    const current = [...original, terminal(4, 40)];

    expect(
      applyCloseTabsPlan(current, 1, plan)?.tabs.map((tab) => tab.id),
    ).toEqual([1, 4]);
  });

  it("does not close a planned tab that moved to another space", () => {
    const tabs = [terminal(1, 10), terminal(2, 20), terminal(3, 30, "b")];
    const result = applyCloseTabsPlan(tabs, 1, {
      closeIds: [2, 3],
      nextActiveId: 1,
    });

    expect(result?.tabs.map((tab) => tab.id)).toEqual([1, 3]);
    expect(result?.closeIds).toEqual([2]);
  });

  it("falls back to the anchor when the planned active tab is unavailable", () => {
    const result = applyCloseTabsPlan([terminal(1, 10), terminal(2, 20)], 1, {
      closeIds: [2],
      nextActiveId: 2,
    });

    expect(result?.nextActiveId).toBe(1);
  });

  it("does nothing when the anchor no longer exists", () => {
    expect(
      applyCloseTabsPlan([terminal(2, 20)], 1, {
        closeIds: [2],
        nextActiveId: 1,
      }),
    ).toBeNull();
  });
});
