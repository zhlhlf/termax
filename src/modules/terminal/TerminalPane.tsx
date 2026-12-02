import type { TerminalSearchController } from "@/modules/terminal/search/TerminalSearchController";
import { useTheme } from "@/modules/theme";
import {
  forwardRef,
  memo,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import {
  handleTerminalRightClick,
  shouldHandleTerminalRightClick,
} from "./lib/terminalRightClick";
import { useTerminalSession } from "./lib/useTerminalSession";

export type TerminalPaneHandle = {
  write: (data: string) => void;
  focus: () => void;
  getBuffer: (maxLines?: number) => string | null;
  getSelection: () => string | null;
};

export type TerminalPaneProps = {
  /** Stable identifier for this leaf (passed back through callbacks). */
  leafId: number;
  /** Tab containing this pane is on screen. */
  visible: boolean;
  /** This leaf is the active pane within its tab and receives auto-focus. */
  focused?: boolean;
  initialCwd?: string;
  onSearchReady?: (leafId: number, addon: TerminalSearchController) => void;
  onExit?: (leafId: number, code: number) => void;
  onCwd?: (leafId: number, cwd: string) => void;
};

export const TerminalPane = memo(
  forwardRef<TerminalPaneHandle, TerminalPaneProps>(function TerminalPane(
    {
      leafId,
      visible,
      focused = true,
      initialCwd,
      onSearchReady,
      onExit,
      onCwd,
    },
    ref,
  ) {
    const containerRef = useRef<HTMLDivElement>(null);
    const { resolvedMode, activeTheme } = useTheme();
    const session = useTerminalSession({
      leafId,
      container: containerRef,
      visible,
      focused,
      initialCwd,
      onSearchReady: (search) => onSearchReady?.(leafId, search),
      onExit: (code) => onExit?.(leafId, code),
      onCwd: (cwd) => onCwd?.(leafId, cwd),
    });

    useEffect(() => {
      void resolvedMode;
      void activeTheme;
      const id = requestAnimationFrame(() => session.applyTheme());
      return () => cancelAnimationFrame(id);
    }, [resolvedMode, activeTheme, session]);

    useEffect(() => {
      const target = containerRef.current;
      if (!target) return;
      const handlePointerDown = (event: PointerEvent) => {
        if (
          event.button !== 2 ||
          event.ctrlKey ||
          event.metaKey ||
          !shouldHandleTerminalRightClick(event, session.mouseTracking())
        )
          return;
        event.preventDefault();
        void handleTerminalRightClick(leafId);
      };
      const handleContextMenu = (event: MouseEvent) => {
        event.preventDefault();
      };
      target.addEventListener("pointerdown", handlePointerDown, true);
      target.addEventListener("contextmenu", handleContextMenu);
      return () => {
        target.removeEventListener("pointerdown", handlePointerDown, true);
        target.removeEventListener("contextmenu", handleContextMenu);
      };
    }, [leafId, session]);

    useImperativeHandle(
      ref,
      () => ({
        write: session.write,
        focus: session.focus,
        getBuffer: session.getBuffer,
        getSelection: session.getSelection,
      }),
      [session],
    );

    return (
      <div
        data-terax-terminal-surface=""
        className="relative h-full w-full overflow-hidden"
        style={{
          visibility: visible ? "visible" : "hidden",
          pointerEvents: visible ? "auto" : "none",
        }}
      >
        <div ref={containerRef} className="absolute inset-0" />
      </div>
    );
  }),
);
