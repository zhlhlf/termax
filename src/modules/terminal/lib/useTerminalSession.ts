import {
  ensureImportedFontsLoaded,
  ensureMonoFontsLoaded,
  TERMINAL_FONT_READY_EVENT,
} from "@/lib/fonts";
import { usePreferencesStore } from "@/modules/settings/preferences";
import type { TerminalSearchController } from "@/modules/terminal/search/TerminalSearchController";
import { invoke } from "@tauri-apps/api/core";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
import { DormantRing } from "./dormantRing";
import {
  createShellIntegrationState,
  registerCwdHandler,
  registerOsc52ClipboardHandler,
  registerPromptTracker,
} from "./osc-handlers";
import { openPty, type PtySession } from "./pty-bridge";
import {
  acquireSlot,
  applyBackgroundActive,
  applyCellBackgroundOpacity,
  applyCursorBlink,
  applyCursorStyle,
  applyLetterSpacing,
  applyTheme as applyPoolTheme,
  applyScreenReader,
  applyScrollback,
  applyTerminalFont,
  applyWebglPreference,
  configureRendererPool,
  discardRetainedSlot,
  disposeLeafSlot,
  focusSlot,
  getLiveSlotForLeaf,
  getSlotForLeaf,
  isLeafAltScreen,
  parkLeafSlot,
  pasteIntoLeaf,
  poolSize,
  poolSlotStats,
  refreshLeafSlot,
  releaseSlot,
  setSlotFocused,
  xtermRendererDiagnostics,
} from "./rendererPool";
import { writeTerminalClipboard } from "./terminalClipboard";
import { registerXtermDiagnostics } from "./terminalDiagnosticsRegistry";
import { encodeTerminalSubmission } from "./terminalInputEncoding";
import { useTerminalFont } from "./useTerminalFont";

type Callbacks = {
  onSearchReady?: (addon: TerminalSearchController) => void;
  onExit?: (code: number) => void;
  onCwd?: (cwd: string) => void;
};

type Session = {
  pty: PtySession | null;
  ptyOpening: boolean;
  initialCwd: string | undefined;
  lastCwd: string | null;
  pendingExit: number | null;
  shellExited: boolean;
  callbacks: Callbacks;
  visibleNow: boolean;
  focusedNow: boolean;
  disposed: boolean;
  cols: number;
  rows: number;
  container: HTMLDivElement | null;
  snapshot: string | null;
  searchQuery: string | null;
  dormantRing: DormantRing;
  pendingInput: string;
  hasSlot: boolean;
  altScreenAtRelease: boolean;
  commandRunning: boolean;
  hiddenReleaseTimer: ReturnType<typeof setTimeout> | null;
  spawnFailed: boolean;
};

const sessions = new Map<number, Session>();
const readyLeaves = new Set<number>();
const readyWaiters = new Map<
  number,
  { resolve: () => void; timer: ReturnType<typeof setTimeout> }[]
>();
const PENDING_INPUT_MAX = 256 * 1024;
const HIDDEN_RELEASE_DELAY_MS = 300;

export function hasXtermSession(leafId: number): boolean {
  return sessions.has(leafId);
}

function markSessionReady(leafId: number): void {
  if (readyLeaves.has(leafId)) return;
  readyLeaves.add(leafId);
  const waiters = readyWaiters.get(leafId);
  if (!waiters) return;
  readyWaiters.delete(leafId);
  for (const waiter of waiters) {
    clearTimeout(waiter.timer);
    waiter.resolve();
  }
}

export function whenSessionReady(
  leafId: number,
  timeoutMs = 4_000,
): Promise<void> {
  if (readyLeaves.has(leafId)) return Promise.resolve();
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      const waiters = readyWaiters.get(leafId);
      const index =
        waiters?.findIndex((waiter) => waiter.timer === timer) ?? -1;
      if (waiters && index >= 0) waiters.splice(index, 1);
      resolve();
    }, timeoutMs);
    const waiters = readyWaiters.get(leafId) ?? [];
    waiters.push({ resolve, timer });
    readyWaiters.set(leafId, waiters);
  });
}

function queuePendingInput(session: Session, data: string): void {
  if (session.pendingInput.length + data.length > PENDING_INPUT_MAX) return;
  session.pendingInput += data;
}

export function writeToSession(leafId: number, data: string): boolean {
  const session = sessions.get(leafId);
  if (!session || session.shellExited || session.disposed) return false;
  if (session.pty) {
    void session.pty.write(data);
    return true;
  }
  queuePendingInput(session, data);
  return true;
}

export function submitToLeaf(leafId: number, text: string): void {
  const session = sessions.get(leafId);
  if (!session || session.shellExited || session.disposed) return;
  const bracketedPaste =
    getLiveSlotForLeaf(leafId)?.term.modes.bracketedPasteMode ?? false;
  const data = encodeTerminalSubmission(text, bracketedPaste);
  if (session.pty) void session.pty.write(data);
  else queuePendingInput(session, data);
}

export function interruptLeaf(leafId: number): void {
  void sessions.get(leafId)?.pty?.write("\x03");
}

export function pasteIntoSession(leafId: number, text: string): boolean {
  return pasteIntoLeaf(leafId, text);
}

export function leafCwd(leafId: number): string | null {
  return sessions.get(leafId)?.lastCwd ?? null;
}

export function leafGridSelection(leafId: number): string | null {
  const selection = getLiveSlotForLeaf(leafId)?.term.getSelection() ?? "";
  return selection.length > 0 ? selection : null;
}

export function clearLeafSelection(leafId: number): boolean {
  const slot = getLiveSlotForLeaf(leafId);
  if (!slot) return false;
  slot.term.clearSelection();
  return true;
}

export function clearFocusedTerminal(): boolean {
  for (const [leafId, session] of sessions) {
    if (!session.visibleNow || !session.focusedNow || session.disposed)
      continue;
    const slot = getSlotForLeaf(leafId);
    if (!slot) continue;
    slot.term.clear();
    return true;
  }
  return false;
}

export function clearLeafTerminal(leafId: number): boolean {
  const slot = getSlotForLeaf(leafId);
  if (slot) {
    slot.term.clear();
    return true;
  }
  const live = getLiveSlotForLeaf(leafId);
  if (!live) return false;
  discardRetainedSlot(leafId);
  return true;
}

export function selectLeafViewport(leafId: number): boolean {
  const slot = getLiveSlotForLeaf(leafId);
  if (!slot) return false;
  slot.term.selectAll();
  slot.term.focus();
  return true;
}

export function focusSession(leafId: number): void {
  focusSlot(leafId);
}

export function leafIdForPty(ptyId: number): number | null {
  for (const [leafId, session] of sessions) {
    if (session.pty?.id === ptyId) return leafId;
  }
  return null;
}

export function ptyIdForLeaf(leafId: number): number | null {
  return sessions.get(leafId)?.pty?.id ?? null;
}

function leafBusy(session: Session): boolean {
  return session.commandRunning;
}

function scheduleHiddenRelease(leafId: number, session: Session): void {
  if (session.visibleNow || !session.hasSlot) return;
  cancelHiddenRelease(session);
  session.hiddenReleaseTimer = setTimeout(() => {
    session.hiddenReleaseTimer = null;
    if (session.disposed || session.visibleNow || !session.hasSlot) return;
    if (isLeafAltScreen(leafId) || leafBusy(session)) return;
    unbindLeafFromSlot(leafId, session);
  }, HIDDEN_RELEASE_DELAY_MS);
}

function cancelHiddenRelease(session: Session): void {
  if (session.hiddenReleaseTimer === null) return;
  clearTimeout(session.hiddenReleaseTimer);
  session.hiddenReleaseTimer = null;
}

async function releaseIfIdle(leafId: number, session: Session): Promise<void> {
  const busy = await leafHasForegroundJob(leafId);
  if (busy || session.disposed || session.visibleNow || !session.hasSlot)
    return;
  if (isLeafAltScreen(leafId) || leafBusy(session)) return;
  unbindLeafFromSlot(leafId, session);
}

async function leafHasForegroundJob(leafId: number): Promise<boolean> {
  const session = sessions.get(leafId);
  if (!session?.pty || session.shellExited) return false;
  try {
    return await invoke<boolean>("pty_has_foreground_job", {
      id: session.pty.id,
    });
  } catch (error) {
    console.error("[terax] pty_has_foreground_job failed:", leafId, error);
    return false;
  }
}

function onLeafCommandState(leafId: number, running: boolean): void {
  const session = sessions.get(leafId);
  if (!session || session.commandRunning === running) return;
  session.commandRunning = running;
  if (!running) {
    scheduleHiddenRelease(leafId, session);
    return;
  }
  cancelHiddenRelease(session);
  if (!session.visibleNow && !session.hasSlot && session.container) {
    setTimeout(() => {
      if (
        session.disposed ||
        session.visibleNow ||
        session.hasSlot ||
        !session.container ||
        !leafBusy(session)
      ) {
        return;
      }
      bindLeafToSlot(leafId, session);
      parkLeafSlot(leafId);
    }, 0);
  }
}

configureRendererPool({
  resolveLeaf(leafId) {
    const session = sessions.get(leafId);
    if (!session) return null;
    return {
      writeToPty: (data) => {
        if (session.spawnFailed) {
          if (data.includes("\r")) void respawnSession(leafId);
          return;
        }
        if (session.pty) void session.pty.write(data);
        else queuePendingInput(session, data);
      },
      resizePty: (cols, rows) => {
        session.cols = cols;
        session.rows = rows;
        void session.pty?.resize(cols, rows);
      },
      kickPty: (cols, rows) => {
        const pty = session.pty;
        if (!pty || cols <= 0 || rows <= 0) return;
        void pty
          .resize(cols, rows + 1)
          .then(() => pty.resize(cols, rows))
          .catch((error) => console.warn("[terax] kickPty failed:", error));
      },
    };
  },
  evictLeaf(leafId) {
    const session = sessions.get(leafId);
    if (session) unbindLeafFromSlot(leafId, session);
  },
  isLeafFocused(leafId) {
    const session = sessions.get(leafId);
    return !!session && session.visibleNow && session.focusedNow;
  },
  isLeafBusy(leafId) {
    const session = sessions.get(leafId);
    return !!session && leafBusy(session);
  },
  isLeafVisible(leafId) {
    return sessions.get(leafId)?.visibleNow ?? false;
  },
  storeSnapshot(leafId, out) {
    const session = sessions.get(leafId);
    if (!session) return;
    session.snapshot = out.snapshot;
    if (out.cols > 0) session.cols = out.cols;
    if (out.rows > 0) session.rows = out.rows;
    session.altScreenAtRelease = out.altScreen;
  },
});

function ensureSession(leafId: number, initialCwd?: string): Session {
  const existing = sessions.get(leafId);
  if (existing) return existing;
  const session: Session = {
    pty: null,
    ptyOpening: false,
    initialCwd,
    lastCwd: null,
    pendingExit: null,
    shellExited: false,
    callbacks: {},
    visibleNow: false,
    focusedNow: false,
    disposed: false,
    cols: 0,
    rows: 0,
    container: null,
    snapshot: null,
    searchQuery: null,
    dormantRing: new DormantRing(),
    pendingInput: "",
    hasSlot: false,
    altScreenAtRelease: false,
    commandRunning: false,
    hiddenReleaseTimer: null,
    spawnFailed: false,
  };
  sessions.set(leafId, session);
  void ensureMonoFontsLoaded();
  return session;
}

function deliverPtyBytes(
  leafId: number,
  bytes: Uint8Array,
): void | Promise<void> {
  const session = sessions.get(leafId);
  if (!session || session.disposed) return;
  const slot = getLiveSlotForLeaf(leafId);
  if (!slot) {
    session.dormantRing.push(bytes);
    return;
  }
  return new Promise((resolve) => slot.term.write(bytes, resolve));
}

const SPAWN_RETRY_DELAY_MS = 250;

async function openPtyWithRetry(
  leafId: number,
  session: Session,
  cwd: string | undefined,
): Promise<PtySession> {
  try {
    return await openPtyForSession(leafId, session, cwd);
  } catch (error) {
    console.error("[terax] openPty failed, retrying once:", error);
    await new Promise((resolve) => setTimeout(resolve, SPAWN_RETRY_DELAY_MS));
    if (session.disposed) throw error;
    return openPtyForSession(leafId, session, cwd);
  }
}

function surfaceSpawnFailure(
  leafId: number,
  session: Session,
  error: unknown,
): void {
  console.error("[terax] shell spawn failed:", error);
  session.shellExited = true;
  session.spawnFailed = true;
  const detail = String(error)
    .replace(/[\x00-\x1f\x7f]/g, " ")
    .slice(0, 300);
  deliverPtyBytes(
    leafId,
    new TextEncoder().encode(
      `\r\n\x1b[31m[terax] failed to start shell: ${detail}\x1b[0m\r\n\x1b[2mpress Enter to retry\x1b[0m\r\n`,
    ),
  );
}

async function openPtyForSession(
  leafId: number,
  session: Session,
  cwd: string | undefined,
): Promise<PtySession> {
  const startCols = session.cols > 0 ? session.cols : 80;
  const startRows = session.rows > 0 ? session.rows : 24;
  const pty = await openPty(
    startCols,
    startRows,
    {
      onData: (bytes) => deliverPtyBytes(leafId, bytes),
      onExit: (code) => {
        session.shellExited = true;
        session.pty = null;
        session.pendingInput = "";
        session.commandRunning = false;
        const slot = getSlotForLeaf(leafId);
        if (slot) slot.term.options.disableStdin = true;
        scheduleHiddenRelease(leafId, session);
        if (session.callbacks.onExit) session.callbacks.onExit(code);
        else session.pendingExit = code;
      },
    },
    cwd,
    usePreferencesStore.getState().terminalShell || undefined,
    leafId,
  );
  if (
    session.cols > 0 &&
    session.rows > 0 &&
    (session.cols !== startCols || session.rows !== startRows)
  ) {
    void pty.resize(session.cols, session.rows);
  }
  return pty;
}

function bindLeafToSlot(leafId: number, session: Session): void {
  if (!session.container) return;
  const altScreen = session.altScreenAtRelease;
  session.altScreenAtRelease = false;
  acquireSlot({
    leafId,
    container: session.container,
    snapshot: session.snapshot,
    altScreen,
    drainRing: (write) => session.dormantRing.drain(write),
    shellExited: session.shellExited && !session.spawnFailed,
    searchQuery: session.searchQuery,
    cols: session.cols,
    rows: session.rows,
    registerOsc: (term) => {
      const shellState = createShellIntegrationState();
      const prompt = registerPromptTracker(term, shellState, (running) =>
        onLeafCommandState(leafId, running),
      );
      const cwd = registerCwdHandler(
        term,
        (next) => {
          markSessionReady(leafId);
          if (session.lastCwd === next) return;
          session.lastCwd = next;
          session.callbacks.onCwd?.(next);
        },
        shellState,
      );
      const osc52 = registerOsc52ClipboardHandler(term, writeTerminalClipboard);
      return [prompt.dispose, cwd, osc52];
    },
    onSearchReady: (addon) => session.callbacks.onSearchReady?.(addon),
  });
  session.snapshot = null;
  session.hasSlot = true;
  if (session.lastCwd !== null) session.callbacks.onCwd?.(session.lastCwd);
  if (session.pendingExit !== null) {
    const code = session.pendingExit;
    session.pendingExit = null;
    session.callbacks.onExit?.(code);
  }
}

function unbindLeafFromSlot(leafId: number, session: Session): void {
  if (!session.hasSlot) return;
  const out = releaseSlot(leafId);
  if (out?.cols) session.cols = out.cols;
  if (out?.rows) session.rows = out.rows;
  session.hasSlot = false;
}

function attachSession(
  leafId: number,
  container: HTMLDivElement,
  callbacks: Callbacks,
): void {
  const session = sessions.get(leafId);
  if (!session || session.disposed) return;
  session.callbacks = callbacks;
  session.container = container;
  if (session.visibleNow) bindLeafToSlot(leafId, session);
  if (session.pty || session.ptyOpening || session.shellExited) return;

  session.ptyOpening = true;
  void openPtyWithRetry(leafId, session, session.initialCwd)
    .then((pty) => {
      session.ptyOpening = false;
      if (session.disposed || session.shellExited) {
        void pty.close();
        return;
      }
      session.pty = pty;
      markSessionReady(leafId);
      if (session.pendingInput) {
        void pty.write(session.pendingInput);
        session.pendingInput = "";
      }
      if (session.cols > 0 && session.rows > 0) {
        void pty.resize(session.cols, session.rows);
      }
    })
    .catch((error) => {
      session.ptyOpening = false;
      if (!session.disposed) surfaceSpawnFailure(leafId, session, error);
    });
}

function detachSession(leafId: number): void {
  const session = sessions.get(leafId);
  if (!session) return;
  unbindLeafFromSlot(leafId, session);
  session.callbacks = {};
  session.container = null;
}

export async function respawnSession(
  leafId: number,
  cwd?: string,
): Promise<void> {
  const session = sessions.get(leafId);
  if (!session || session.disposed) return;
  await session.pty?.close();
  session.pty = null;
  session.snapshot = null;
  session.dormantRing = new DormantRing();
  session.shellExited = false;
  session.pendingExit = null;
  session.pendingInput = "";
  session.altScreenAtRelease = false;
  session.commandRunning = false;
  session.spawnFailed = false;
  cancelHiddenRelease(session);

  const slot = getSlotForLeaf(leafId);
  if (slot) {
    slot.term.options.disableStdin = false;
    slot.term.clear();
    slot.term.reset();
  } else {
    discardRetainedSlot(leafId);
  }

  session.ptyOpening = true;
  let pty: PtySession;
  try {
    pty = await openPtyWithRetry(leafId, session, cwd ?? session.initialCwd);
  } catch (error) {
    session.ptyOpening = false;
    if (!session.disposed) surfaceSpawnFailure(leafId, session, error);
    return;
  }
  session.ptyOpening = false;
  if (session.disposed || session.shellExited) {
    await pty.close();
    return;
  }
  session.pty = pty;
  markSessionReady(leafId);
  if (session.pendingInput) {
    void pty.write(session.pendingInput);
    session.pendingInput = "";
  }
  if (session.cols > 0 && session.rows > 0) {
    void pty.resize(session.cols, session.rows);
  }
}

export async function leafHasForegroundProcess(
  leafId: number,
): Promise<boolean> {
  const session = sessions.get(leafId);
  if (!session?.pty || session.shellExited) return false;
  try {
    return await invoke<boolean>("pty_has_foreground_process", {
      id: session.pty.id,
    });
  } catch (error) {
    console.error(
      "[terax] pty_has_foreground_process failed for leaf",
      leafId,
      error,
    );
    return false;
  }
}

export function disposeSession(leafId: number): void {
  const session = sessions.get(leafId);
  if (!session || session.disposed) return;
  session.disposed = true;
  cancelHiddenRelease(session);
  disposeLeafSlot(leafId);
  session.hasSlot = false;
  session.snapshot = null;
  void session.pty?.close();
  session.pty = null;
  session.pendingInput = "";
  sessions.delete(leafId);
  readyLeaves.delete(leafId);
  const waiters = readyWaiters.get(leafId);
  if (!waiters) return;
  readyWaiters.delete(leafId);
  for (const waiter of waiters) {
    clearTimeout(waiter.timer);
    waiter.resolve();
  }
}

type Options = {
  leafId: number;
  container: React.RefObject<HTMLDivElement | null>;
  visible: boolean;
  focused?: boolean;
  initialCwd?: string;
  onSearchReady?: (addon: TerminalSearchController) => void;
  onExit?: (code: number) => void;
  onCwd?: (cwd: string) => void;
};

export function useTerminalSession({
  leafId,
  container,
  visible,
  focused = true,
  initialCwd,
  onSearchReady,
  onExit,
  onCwd,
}: Options) {
  const callbacks = useRef({ onSearchReady, onExit, onCwd });
  callbacks.current = { onSearchReady, onExit, onCwd };
  const initialCwdRef = useRef(initialCwd);
  initialCwdRef.current = initialCwd;

  useEffect(() => {
    const session = ensureSession(leafId, initialCwdRef.current);
    const node = container.current;
    if (!node) return;
    attachSession(leafId, node, {
      onSearchReady: (addon) => callbacks.current.onSearchReady?.(addon),
      onExit: (code) => callbacks.current.onExit?.(code),
      onCwd: (cwd) => callbacks.current.onCwd?.(cwd),
    });
    if (session.visibleNow && session.focusedNow) focusSlot(leafId);
    return () => detachSession(leafId);
  }, [leafId, container]);

  const { fontFamily, fontWeight, fontSize } = useTerminalFont();
  const zoomLevel = usePreferencesStore((state) => state.zoomLevel);
  const importedFonts = usePreferencesStore(
    (state) => state.terminalImportedFonts,
  );
  useEffect(() => {
    void ensureImportedFontsLoaded(importedFonts);
  }, [importedFonts]);
  useLayoutEffect(() => {
    const apply = (force = false) =>
      applyTerminalFont(
        {
          fontFamily,
          fontWeight,
          fontSize: Math.max(4, Math.round(fontSize * zoomLevel)),
        },
        force,
      );
    apply();
    const onFontReady = () => apply(true);
    window.addEventListener(TERMINAL_FONT_READY_EVENT, onFontReady);
    return () =>
      window.removeEventListener(TERMINAL_FONT_READY_EVENT, onFontReady);
  }, [fontFamily, fontWeight, fontSize, zoomLevel]);

  const letterSpacing = usePreferencesStore(
    (state) => state.terminalLetterSpacing,
  );
  useEffect(() => applyLetterSpacing(letterSpacing), [letterSpacing]);

  const scrollback = usePreferencesStore((state) => state.terminalScrollback);
  useEffect(() => applyScrollback(scrollback), [scrollback]);

  const renderer = usePreferencesStore((state) => state.terminalRenderer);
  useEffect(() => applyWebglPreference(renderer !== "dom"), [renderer]);

  const cursorBlink = usePreferencesStore((state) => state.terminalCursorBlink);
  useEffect(() => applyCursorBlink(cursorBlink), [cursorBlink]);

  const cursorStyle = usePreferencesStore((state) => state.terminalCursorStyle);
  useEffect(() => applyCursorStyle(cursorStyle), [cursorStyle]);

  const backgroundActive = usePreferencesStore(
    (state) => state.backgroundKind === "image" && !!state.backgroundImageId,
  );
  useEffect(() => applyBackgroundActive(backgroundActive), [backgroundActive]);

  const cellBackgroundOpacity = usePreferencesStore(
    (state) => state.terminalCellBackgroundOpacity,
  );
  useEffect(
    () => applyCellBackgroundOpacity(cellBackgroundOpacity),
    [cellBackgroundOpacity],
  );

  const screenReader = usePreferencesStore(
    (state) => state.terminalScreenReader,
  );
  useEffect(() => applyScreenReader(screenReader), [screenReader]);

  useEffect(() => {
    const session = sessions.get(leafId);
    if (!session) return;
    session.visibleNow = visible;
    session.focusedNow = focused;
    if (visible) {
      cancelHiddenRelease(session);
      if (session.container && !session.hasSlot)
        bindLeafToSlot(leafId, session);
      else if (session.hasSlot) refreshLeafSlot(leafId);
      setSlotFocused(leafId, focused);
      if (focused) focusSlot(leafId);
    } else if (session.hasSlot) {
      parkLeafSlot(leafId);
      if (!isLeafAltScreen(leafId) && !leafBusy(session)) {
        void releaseIfIdle(leafId, session);
      }
    }
  }, [leafId, visible, focused]);

  const write = useCallback(
    (data: string) => {
      writeToSession(leafId, data);
    },
    [leafId],
  );
  const focus = useCallback(() => focusSlot(leafId), [leafId]);
  const getBuffer = useCallback(
    (maxLines = 200): string | null => {
      const slot = getLiveSlotForLeaf(leafId);
      if (!slot) return null;
      const buffer = slot.term.buffer.active;
      const lines: string[] = [];
      const start = Math.max(0, buffer.length - maxLines);
      for (let index = start; index < buffer.length; index += 1) {
        lines.push(buffer.getLine(index)?.translateToString(true) ?? "");
      }
      while (lines.length > 0 && lines[lines.length - 1] === "") lines.pop();
      return lines.join("\n");
    },
    [leafId],
  );
  const getSelection = useCallback(() => leafGridSelection(leafId), [leafId]);
  const applyTheme = useCallback(() => applyPoolTheme(), []);
  const mouseTracking = useCallback(
    () => getSlotForLeaf(leafId)?.term.modes.mouseTrackingMode !== "none",
    [leafId],
  );

  return useMemo(
    () => ({
      write,
      focus,
      getBuffer,
      getSelection,
      applyTheme,
      mouseTracking,
    }),
    [write, focus, getBuffer, getSelection, applyTheme, mouseTracking],
  );
}

export function xtermSessionDiagnostics() {
  return {
    poolSize: poolSize(),
    pool: poolSlotStats(),
    sessions: [...sessions.entries()].map(([leafId, session]) => ({
      leafId,
      visible: session.visibleNow,
      focused: session.focusedNow,
      hasSlot: session.hasSlot,
      ptyId: session.pty?.id ?? null,
      shellExited: session.shellExited,
      commandRunning: session.commandRunning,
      ringBytes: session.dormantRing.byteLength(),
      pendingInputBytes: session.pendingInput.length,
      snapshotChars: session.snapshot?.length ?? 0,
    })),
  };
}

registerXtermDiagnostics(() => ({
  renderer: xtermRendererDiagnostics(),
  session: xtermSessionDiagnostics(),
}));

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    for (const leafId of [...sessions.keys()]) disposeSession(leafId);
  });
}
