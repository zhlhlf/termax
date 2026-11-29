import { BoundedResourceTrace } from "@/modules/terminal/lib/BoundedResourceTrace";
import { ptyTransportDiagnostics } from "@/modules/terminal/lib/pty-bridge";
import { readXtermDiagnostics } from "@/modules/terminal/lib/terminalDiagnosticsRegistry";
import { terminalResizeInteractionActive } from "@/modules/terminal/lib/terminalResizeInteraction";
import { invoke } from "@tauri-apps/api/core";

export function terminalDebugStats() {
  return {
    schemaVersion: 1,
    timestamp: Date.now(),
    ptyTransport: ptyTransportDiagnostics(),
    terminalResizeInteractionActive: terminalResizeInteractionActive(),
    xterm: readXtermDiagnostics(),
    domCanvases: domCanvasCount(),
    jsHeapBytes:
      (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory
        ?.usedJSHeapSize ?? null,
  };
}

export async function terminalDebugSnapshot() {
  const native = await invoke("pty_diagnostics");
  return { ...terminalDebugStats(), native };
}

export function installTerminalDiagnostics(): void {
  Object.assign(window, {
    __teraxTerm: terminalDebugStats,
    __teraxTermSnapshot: terminalDebugSnapshot,
    __teraxTermTrace: recordTerminalResources,
  });
}

let activeTrace: { stop: () => unknown } | null = null;

export function recordTerminalResources() {
  activeTrace?.stop();
  const trace = new BoundedResourceTrace<ReturnType<typeof resourceSample>>();
  const capture = () => trace.record(resourceSample());
  const timer = setInterval(capture, 1_000);
  const deadline = setTimeout(() => recording.stop(), 10 * 60_000);
  let stopped = false;
  const recording = {
    snapshot: () => trace.snapshot(),
    stop: () => {
      if (!stopped) {
        stopped = true;
        clearInterval(timer);
        clearTimeout(deadline);
        capture();
        if (activeTrace === recording) activeTrace = null;
      }
      return trace.snapshot();
    },
  };
  activeTrace = recording;
  capture();
  return recording;
}

function resourceSample() {
  return {
    timestamp: Date.now(),
    ptyTransport: ptyTransportDiagnostics(),
    xterm: readXtermDiagnostics(),
    domCanvases: domCanvasCount(),
    jsHeapBytes:
      (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory
        ?.usedJSHeapSize ?? null,
  };
}

function domCanvasCount(): number {
  return typeof document === "undefined"
    ? 0
    : document.querySelectorAll("canvas").length;
}

if (import.meta.hot) import.meta.hot.dispose(() => activeTrace?.stop());
