import { afterEach, describe, expect, it, vi } from "vitest";

const { openUrl } = vi.hoisted(() => ({ openUrl: vi.fn() }));

vi.mock("@tauri-apps/plugin-opener", () => ({ openUrl }));

import { createTerminalLinkHandler } from "./terminalLinks";

describe("createTerminalLinkHandler", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("opens OSC 8 links natively and restores late-bound terminal focus", async () => {
    openUrl.mockResolvedValue(undefined);
    const initialFocus = vi.fn();
    let focus = initialFocus;
    const handler = createTerminalLinkHandler(() => focus());
    focus = vi.fn();

    handler.activate(
      { ctrlKey: true } as MouseEvent,
      "https://chatgpt.com/codex/settings/usage",
    );

    expect(openUrl).toHaveBeenCalledWith(
      "https://chatgpt.com/codex/settings/usage",
    );
    await vi.waitFor(() => expect(focus).toHaveBeenCalledOnce());
    expect(initialFocus).not.toHaveBeenCalled();
  });

  it("ignores a plain click", () => {
    const handler = createTerminalLinkHandler(() => {});

    handler.activate(
      { button: 0, ctrlKey: false, metaKey: false } as MouseEvent,
      "https://example.com",
    );

    expect(openUrl).not.toHaveBeenCalled();
  });

  it("ignores a plain right click", () => {
    const handler = createTerminalLinkHandler(() => {});

    handler.activate(
      { button: 2, ctrlKey: false, metaKey: false } as MouseEvent,
      "https://example.com",
    );

    expect(openUrl).not.toHaveBeenCalled();
  });

  it("opens a right-clicked link while Ctrl is held", () => {
    openUrl.mockResolvedValue(undefined);
    const handler = createTerminalLinkHandler(() => {});

    handler.activate(
      { button: 2, ctrlKey: true, metaKey: false } as MouseEvent,
      "https://example.com",
    );

    expect(openUrl).toHaveBeenCalledWith("https://example.com");
  });
});
