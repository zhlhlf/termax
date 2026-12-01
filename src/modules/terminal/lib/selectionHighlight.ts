import type { Terminal } from "@xterm/xterm";

const SELECTION_TINT = "rgba(135, 206, 235, 0.2)";

export type SelectionSpan = {
  readonly row: number;
  readonly from: number;
  readonly to: number;
};

export function selectionSpans(
  start: { readonly x: number; readonly y: number },
  end: { readonly x: number; readonly y: number },
  viewportY: number,
  cols: number,
  rows: number,
): SelectionSpan[] {
  let startX: number;
  let endX: number;
  let firstRow: number;
  let lastRow: number;
  if (start.y < end.y || (start.y === end.y && start.x <= end.x)) {
    startX = start.x;
    endX = end.x;
    firstRow = start.y;
    lastRow = end.y;
  } else {
    startX = end.x;
    endX = start.x;
    firstRow = end.y;
    lastRow = start.y;
  }

  const spans: SelectionSpan[] = [];
  const firstVisible = Math.max(0, firstRow - viewportY);
  const lastVisible = Math.min(rows - 1, lastRow - viewportY);
  for (let row = firstVisible; row <= lastVisible; row++) {
    const line = row + viewportY;
    const from = line === firstRow ? startX : 0;
    const to = line === lastRow ? endX : cols;
    if (to > from) spans.push({ row, from, to });
  }
  return spans;
}

type SelectionModel = {
  isCellSelected?: (...args: unknown[]) => boolean;
};

const patchedModels = new WeakSet<object>();
let surfaceTransparent = false;
let surfaceWatchBound = false;

function readSurfaceTransparent(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.dataset.appAlpha === "on";
}

function bindSurfaceWatch(): void {
  if (surfaceWatchBound || typeof document === "undefined") return;
  surfaceWatchBound = true;
  surfaceTransparent = readSurfaceTransparent();
  new MutationObserver(() => {
    surfaceTransparent = readSurfaceTransparent();
  }).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-app-alpha"],
  });
}

export function selectionSurfaceTransparent(): boolean {
  bindSurfaceWatch();
  return surfaceTransparent;
}

/**
 * xterm pre-blends the selection colour with the terminal background and
 * always paints it opaque. While the terminal surface is translucent that
 * turns a 30% tint into a near-black block, so the webgl selection paint is
 * disabled and the selection overlay draws the translucent tint instead.
 */
export function suppressNativeSelectionPaint(addon: unknown): void {
  try {
    const renderer = (
      addon as {
        _renderer?: { _model?: { selection?: SelectionModel } } | null;
      }
    )._renderer;
    const model = renderer?._model?.selection;
    if (!model || typeof model.isCellSelected !== "function") return;
    if (patchedModels.has(model)) return;
    patchedModels.add(model);
    const original = model.isCellSelected;
    model.isCellSelected = function (
      this: unknown,
      ...args: unknown[]
    ): boolean {
      return selectionSurfaceTransparent() ? false : original.apply(this, args);
    };
  } catch {}
}

export function installSelectionHighlight(term: Terminal): () => void {
  bindSurfaceWatch();
  const doc = term.element?.ownerDocument ?? document;
  let host: HTMLDivElement | null = null;
  let cells: HTMLDivElement[] = [];
  let frame = 0;
  let disposed = false;

  const ensureHost = (): HTMLDivElement | null => {
    const screen = term.element?.querySelector<HTMLElement>(".xterm-screen");
    if (!screen) return null;
    if (!host || host.parentElement !== screen) {
      host?.remove();
      host = doc.createElement("div");
      host.setAttribute("aria-hidden", "true");
      host.style.cssText =
        "position:absolute;inset:0;z-index:0;pointer-events:none;overflow:hidden;display:none;";
      screen.insertBefore(host, screen.firstChild);
      cells = [];
    }
    return host;
  };

  const cellAt = (parent: HTMLDivElement, index: number): HTMLDivElement => {
    const existing = cells[index];
    if (existing) return existing;
    const cell = doc.createElement("div");
    cell.style.cssText = `position:absolute;background-color:${SELECTION_TINT};border-radius:1px;`;
    parent.appendChild(cell);
    cells[index] = cell;
    return cell;
  };

  const render = (): void => {
    frame = 0;
    if (disposed) return;
    const parent = ensureHost();
    if (!parent) return;
    if (!selectionSurfaceTransparent() || !term.hasSelection()) {
      parent.style.display = "none";
      return;
    }
    const range = term.getSelectionPosition();
    const screen = parent.parentElement;
    if (!range || !screen) {
      parent.style.display = "none";
      return;
    }
    const cellW = screen.clientWidth / term.cols;
    const cellH = screen.clientHeight / term.rows;
    if (!(cellW > 0 && cellH > 0)) {
      parent.style.display = "none";
      return;
    }
    const spans = selectionSpans(
      range.start,
      range.end,
      term.buffer.active.viewportY,
      term.cols,
      term.rows,
    );
    if (spans.length === 0) {
      parent.style.display = "none";
      return;
    }
    parent.style.display = "block";
    for (let i = 0; i < spans.length; i++) {
      const span = spans[i];
      const cell = cellAt(parent, i);
      cell.style.display = "block";
      cell.style.left = `${span.from * cellW}px`;
      cell.style.top = `${span.row * cellH}px`;
      cell.style.width = `${(span.to - span.from) * cellW}px`;
      cell.style.height = `${cellH}px`;
    }
    for (let i = spans.length; i < cells.length; i++) {
      cells[i].style.display = "none";
    }
  };

  const schedule = (): void => {
    if (frame || disposed) return;
    frame = requestAnimationFrame(render);
  };

  const disposers = [
    term.onRender(schedule),
    term.onSelectionChange(schedule),
    term.onScroll(schedule),
    term.onResize(schedule),
  ];

  // xterm only fires onSelectionChange when the drag ends, so a selection
  // being extended would stay invisible until mouseup without this.
  let dragging = false;
  const onDragMove = (): void => schedule();
  const onMouseDown = (event: MouseEvent): void => {
    if (event.button !== 0) return;
    dragging = true;
    doc.addEventListener("mousemove", onDragMove, true);
  };
  const onMouseUp = (): void => {
    if (!dragging) return;
    dragging = false;
    doc.removeEventListener("mousemove", onDragMove, true);
    schedule();
  };
  const element = term.element;
  element?.addEventListener("mousedown", onMouseDown, true);
  doc.addEventListener("mouseup", onMouseUp, true);

  schedule();

  return () => {
    disposed = true;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    for (const d of disposers) {
      try {
        d.dispose();
      } catch {}
    }
    element?.removeEventListener("mousedown", onMouseDown, true);
    doc.removeEventListener("mousemove", onDragMove, true);
    doc.removeEventListener("mouseup", onMouseUp, true);
    host?.remove();
    host = null;
    cells = [];
  };
}
