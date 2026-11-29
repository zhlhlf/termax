import { describe, expect, it, vi } from "vitest";
import type { Terminal } from "@xterm/xterm";
import {
  createShellIntegrationState,
  registerCwdHandler,
  registerOsc52ClipboardHandler,
  registerPromptTracker,
} from "./osc-handlers";

vi.mock("@/lib/platform", () => ({ IS_WINDOWS: true }));

type OscHandler = (data: string) => boolean | Promise<boolean>;

function makeFakeTerm() {
  const handlers = new Map<number, OscHandler>();
  const term = {
    parser: {
      registerOscHandler(code: number, handler: OscHandler) {
        handlers.set(code, handler);
        return { dispose: () => handlers.delete(code) };
      },
    },
    registerMarker: vi.fn().mockReturnValue({
      isDisposed: false,
      dispose: vi.fn(),
    }),
  } as unknown as Terminal;
  return { term, handlers };
}

async function flushClipboardQueue() {
  await Promise.resolve();
}

describe("OSC 7 cwd handler gated by OSC 133 in-command state", () => {
  it("accepts OSC 7 when no command is running", () => {
    const { term, handlers } = makeFakeTerm();
    const state = createShellIntegrationState();
    const onCwd = vi.fn();
    registerPromptTracker(term, state);
    registerCwdHandler(term, onCwd, state);

    handlers.get(133)?.("A");
    handlers.get(7)?.("file://host/home/me/project");

    expect(onCwd).toHaveBeenCalledWith("/home/me/project");
  });

  it("maps git-bash /c/ cwd to a Windows drive path", () => {
    const { term, handlers } = makeFakeTerm();
    const state = createShellIntegrationState();
    const onCwd = vi.fn();
    registerPromptTracker(term, state);
    registerCwdHandler(term, onCwd, state);

    handlers.get(133)?.("A");
    handlers.get(7)?.("file:///c/Users/leo/project");

    expect(onCwd).toHaveBeenCalledWith("C:/Users/leo/project");
  });

  it("rejects OSC 7 emitted while a command is running", () => {
    const { term, handlers } = makeFakeTerm();
    const state = createShellIntegrationState();
    const onCwd = vi.fn();
    registerPromptTracker(term, state);
    registerCwdHandler(term, onCwd, state);

    handlers.get(133)?.("A");
    handlers.get(133)?.("B");
    handlers.get(7)?.("file://host/etc");

    expect(onCwd).not.toHaveBeenCalled();
  });

  it("re-accepts OSC 7 after command finishes", () => {
    const { term, handlers } = makeFakeTerm();
    const state = createShellIntegrationState();
    const onCwd = vi.fn();
    registerPromptTracker(term, state);
    registerCwdHandler(term, onCwd, state);

    handlers.get(133)?.("A");
    handlers.get(133)?.("B");
    handlers.get(7)?.("file://host/etc");
    handlers.get(133)?.("D;0");
    handlers.get(7)?.("file://host/home/me/new-cwd");

    expect(onCwd).toHaveBeenCalledTimes(1);
    expect(onCwd).toHaveBeenCalledWith("/home/me/new-cwd");
  });

  it("works without state for legacy callers", () => {
    const { term, handlers } = makeFakeTerm();
    const onCwd = vi.fn();
    registerCwdHandler(term, onCwd);

    handlers.get(7)?.("file://host/home/me/project");
    expect(onCwd).toHaveBeenCalledWith("/home/me/project");
  });

  it("normalizes Windows drive-letter OSC 7 paths", () => {
    const { term, handlers } = makeFakeTerm();
    const onCwd = vi.fn();
    registerCwdHandler(term, onCwd);

    handlers.get(7)?.("file:///C:/Users/me/project");
    expect(onCwd).toHaveBeenCalledWith("C:/Users/me/project");
  });
});

describe("OSC 133 command-state tracking", () => {
  it("reports running only between C and D", () => {
    const { term, handlers } = makeFakeTerm();
    const onCommandState = vi.fn();
    registerPromptTracker(term, undefined, onCommandState);

    handlers.get(133)?.("A");
    expect(onCommandState).toHaveBeenLastCalledWith(false);
    handlers.get(133)?.("B");
    expect(onCommandState).toHaveBeenCalledTimes(1);
    handlers.get(133)?.("C;claude");
    expect(onCommandState).toHaveBeenLastCalledWith(true);
    handlers.get(133)?.("D;0");
    expect(onCommandState).toHaveBeenLastCalledWith(false);
  });

  it("clears running state on a bare new prompt when D was lost", () => {
    const { term, handlers } = makeFakeTerm();
    const onCommandState = vi.fn();
    registerPromptTracker(term, undefined, onCommandState);

    handlers.get(133)?.("C;vim");
    expect(onCommandState).toHaveBeenLastCalledWith(true);
    handlers.get(133)?.("A");
    expect(onCommandState).toHaveBeenLastCalledWith(false);
  });
});

describe("OSC 52 clipboard handler", () => {
  it("writes decoded clipboard payloads", async () => {
    const { term, handlers } = makeFakeTerm();
    const writeClipboard = vi.fn();
    registerOsc52ClipboardHandler(term, writeClipboard);

    const result = handlers.get(52)?.("c;SGVsbG8=");
    await flushClipboardQueue();

    expect(result).toBe(true);
    expect(writeClipboard).toHaveBeenCalledWith("Hello");
  });

  it("decodes UTF-8 payloads", async () => {
    const { term, handlers } = makeFakeTerm();
    const writeClipboard = vi.fn();
    registerOsc52ClipboardHandler(term, writeClipboard);

    handlers.get(52)?.("c;8J+YgCBtZXJoYWJh");
    await flushClipboardQueue();

    expect(writeClipboard).toHaveBeenCalledWith("\u{1F600} merhaba");
  });

  it("does not block the parser on clipboard writes", async () => {
    const { term, handlers } = makeFakeTerm();
    const writeClipboard = vi.fn(() => new Promise<void>(() => {}));
    registerOsc52ClipboardHandler(term, writeClipboard);

    const result = handlers.get(52)?.("c;SGVsbG8=");

    expect(result).toBe(true);
    expect(writeClipboard).not.toHaveBeenCalled();
    await flushClipboardQueue();
    expect(writeClipboard).toHaveBeenCalledWith("Hello");
  });

  it("ignores primary-selection-only payloads", async () => {
    const { term, handlers } = makeFakeTerm();
    const writeClipboard = vi.fn();
    registerOsc52ClipboardHandler(term, writeClipboard);

    await handlers.get(52)?.("p;SGVsbG8=");
    await flushClipboardQueue();

    expect(writeClipboard).not.toHaveBeenCalled();
  });

  it("ignores clipboard queries and malformed payloads", async () => {
    const { term, handlers } = makeFakeTerm();
    const writeClipboard = vi.fn();
    registerOsc52ClipboardHandler(term, writeClipboard);

    await handlers.get(52)?.("c;?");
    await handlers.get(52)?.("c;not base64!");
    await handlers.get(52)?.("s;SGVsbG8=");
    await flushClipboardQueue();

    expect(writeClipboard).not.toHaveBeenCalled();
  });

  it("ignores oversized payloads", async () => {
    const { term, handlers } = makeFakeTerm();
    const writeClipboard = vi.fn();
    registerOsc52ClipboardHandler(term, writeClipboard);

    await handlers.get(52)?.(`c;${"A".repeat(1_398_110)}`);
    await flushClipboardQueue();

    expect(writeClipboard).not.toHaveBeenCalled();
  });
});
