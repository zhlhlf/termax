const RGB_MASK = 0xffffff;
const BLACK_RGB = 0x000000;
const DARK_BACKGROUND_MAX_CHANNEL = 0x40;
const DARK_BACKGROUND_MAX_SPREAD = 0x08;
export const CELL_BACKGROUND_OPACITY_DEFAULT = 0.6;
const BACKGROUND_HEX_STYLE = /^background-color:#([0-9a-fA-F]{6})$/;
const INVERTED_DEFAULT_COLOR = 257;
const INJECTED_BACKGROUND_RULE =
  /(\.xterm-bg-(\d+)\s*\{\s*background-color:\s*)([^;}]+)/g;

type SurfaceMode = "solid" | "app-alpha" | "image";

type ThemeColor = { rgba: number };

type ThemeColors = {
  ansi?: ReadonlyArray<ThemeColor>;
  foreground?: ThemeColor;
};

type RectangleVertices = {
  attributes: Float32Array;
};

type RectangleRenderer = {
  _updateRectangle: (
    vertices: RectangleVertices,
    offset: number,
    fg: number,
    bg: number,
    startX: number,
    endX: number,
    y: number,
  ) => void;
  updateBackgrounds?: (model: BackgroundModel) => void;
  _terminal?: TerminalWithBuffer;
  _themeService?: {
    colors?: ThemeColors;
  };
};

type BackgroundModel = {
  cells: Uint32Array;
};

type BufferCell = {
  getChars: () => string;
  getWidth: () => number;
  isBgDefault: () => boolean;
};

type BufferLine = {
  getCell: (x: number, cell?: BufferCell) => BufferCell | undefined;
};

type TerminalWithBuffer = {
  cols: number;
  rows: number;
  buffer?: {
    active?: {
      type: string;
      viewportY: number;
      getLine: (y: number) => BufferLine | undefined;
    };
  };
};

type RowFactory = {
  _addStyle?: (element: HTMLElement, style: string) => void;
  createRow?: (lineData: BufferLine, ...args: unknown[]) => unknown;
  _teraxTerminal?: TerminalWithBuffer;
};

type DomRenderer = {
  _injectCss?: (colors: ThemeColors) => void;
  _themeService?: { colors?: ThemeColors };
  _themeStyleElement?: HTMLStyleElement;
  _rowFactory?: RowFactory;
};

type TerminalWithDomRenderer = {
  _core?: {
    _renderService?: {
      _renderer?: { value?: DomRenderer | null } | null;
    } | null;
  } | null;
};

let cellBackgroundOpacity = CELL_BACKGROUND_OPACITY_DEFAULT;
let cachedSurfaceMode: SurfaceMode | null = null;
let surfaceWatchBound = false;

const patchedRenderers = new WeakSet<object>();
const patchedDomRenderers = new WeakSet<object>();
const patchedRowFactories = new WeakSet<object>();
const RENDER_MODEL_INDICES_PER_CELL = 4;
const RENDER_MODEL_BG_OFFSET = 1;

export function setCellBackgroundOpacity(value: number): void {
  cellBackgroundOpacity = Number.isFinite(value)
    ? Math.min(1, Math.max(0, value))
    : CELL_BACKGROUND_OPACITY_DEFAULT;
  if (typeof document !== "undefined") cachedSurfaceMode = readSurfaceMode();
}

function readSurfaceMode(): SurfaceMode {
  if (typeof document === "undefined") return "solid";
  const { dataset } = document.documentElement;
  if (dataset.appAlpha === "on") return "app-alpha";
  if (dataset.bgImage === "on") return "image";
  return "solid";
}

function bindSurfaceWatch(): void {
  if (
    surfaceWatchBound ||
    typeof document === "undefined" ||
    typeof MutationObserver === "undefined"
  ) {
    return;
  }
  surfaceWatchBound = true;
  cachedSurfaceMode = readSurfaceMode();
  new MutationObserver(() => {
    cachedSurfaceMode = readSurfaceMode();
  }).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-app-alpha", "data-bg-image"],
  });
}

function surfaceMode(): SurfaceMode {
  if (typeof document === "undefined") return "solid";
  if (typeof MutationObserver === "undefined") return readSurfaceMode();
  bindSurfaceWatch();
  return cachedSurfaceMode ?? readSurfaceMode();
}

function channelToByte(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value * 255)));
}

export function vertexRgb(red: number, green: number, blue: number): number {
  return (
    (channelToByte(red) << 16) |
    (channelToByte(green) << 8) |
    channelToByte(blue)
  );
}

export function isBlackBackground(
  rgb: number,
  ansiBlack: number | undefined,
  ansiBrightBlack: number | undefined,
): boolean {
  return rgb === BLACK_RGB || rgb === ansiBlack || rgb === ansiBrightBlack;
}

/**
 * Codex and other TUIs probe the terminal background and then paint their own
 * panels as blends toward it. While the surface is translucent that probe
 * reports black, so the panels become opaque near-black grays instead of the
 * ANSI black palette. Treat neutral dark fills as part of the terminal
 * background, but leave tinted backgrounds (selections, diffs) alone.
 */
export function isDarkNeutralBackground(rgb: number): boolean {
  const red = (rgb >> 16) & 0xff;
  const green = (rgb >> 8) & 0xff;
  const blue = rgb & 0xff;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  return (
    max <= DARK_BACKGROUND_MAX_CHANNEL &&
    max - min <= DARK_BACKGROUND_MAX_SPREAD
  );
}

/**
 * Solid surfaces keep the theme colour. Translucent surfaces paint a partial
 * fill so a background image or the desktop stays visible. On app-alpha, a
 * neutral dark fill is the terminal background that Codex probed and must
 * disappear fully; coloured fills such as file-list highlights stay readable
 * but see-through.
 */
export function terminalCellBackgroundAlpha(
  rgb: number,
  paletteBlack: boolean,
): number | undefined {
  const mode = surfaceMode();
  if (mode === "solid") return undefined;
  if (mode === "image") return cellBackgroundOpacity;
  if (paletteBlack || isDarkNeutralBackground(rgb)) return 0;
  return cellBackgroundOpacity;
}

export function rgbaCss(rgb: number, alpha: number): string {
  if (alpha === 0) return "transparent";
  const red = (rgb >> 16) & 0xff;
  const green = (rgb >> 8) & 0xff;
  const blue = rgb & 0xff;
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

export function backgroundRgbFromStyle(style: string): number | undefined {
  const match = BACKGROUND_HEX_STYLE.exec(style);
  return match === null ? undefined : Number.parseInt(match[1], 16);
}

function paletteRgb(color: ThemeColor | undefined): number | undefined {
  return color === undefined ? undefined : (color.rgba >>> 8) & RGB_MASK;
}

/**
 * Some colourised programs erase to the end of the line before resetting the
 * directory background. xterm correctly stores those blank cells with the
 * current background, but the result is a long coloured bar in a transparent
 * terminal. Trim only edge-reaching fills that start after the first column so
 * full-row panels and alternate-screen TUIs keep their intentional fills.
 */
export function trailingBackgroundTrimColumn(
  line: BufferLine,
  cols: number,
): number | undefined {
  if (cols <= 0) return undefined;
  const first = line.getCell(0);
  if (!first?.isBgDefault()) return undefined;
  const last = line.getCell(cols - 1);
  if (!last || last.isBgDefault()) return undefined;

  const cell = line.getCell(0);
  let contentEnd = 0;
  for (let x = 0; x < cols; x++) {
    const current = line.getCell(x, cell);
    if (!current) continue;
    if ((current.getChars() ?? "").trim().length === 0) continue;
    contentEnd = Math.max(
      contentEnd,
      Math.min(cols, x + Math.max(1, current.getWidth())),
    );
  }
  return contentEnd > 0 && contentEnd < cols ? contentEnd : undefined;
}

function lineForViewportRow(
  terminal: TerminalWithBuffer,
  row: number,
): BufferLine | undefined {
  const active = terminal.buffer?.active;
  if (active?.type !== "normal") return undefined;
  return active.getLine(active.viewportY + row);
}

function trimModelTrailingBackgrounds(
  model: BackgroundModel,
  terminal: TerminalWithBuffer,
): [number, number][] {
  const changes: [number, number][] = [];
  if (terminal.cols <= 0 || terminal.rows <= 0) return changes;

  for (let y = 0; y < terminal.rows; y++) {
    const line = lineForViewportRow(terminal, y);
    if (!line) continue;
    const trimColumn = trailingBackgroundTrimColumn(line, terminal.cols);
    if (trimColumn === undefined) continue;
    const rowOffset = y * terminal.cols * RENDER_MODEL_INDICES_PER_CELL;
    for (let x = trimColumn; x < terminal.cols; x++) {
      const index =
        rowOffset + x * RENDER_MODEL_INDICES_PER_CELL + RENDER_MODEL_BG_OFFSET;
      if (index >= model.cells.length || model.cells[index] === 0) continue;
      changes.push([index, model.cells[index]]);
      model.cells[index] = 0;
    }
  }
  return changes;
}

export function rewriteInjectedBackgrounds(
  colors: ThemeColors,
  css: string,
): string {
  return css.replace(
    INJECTED_BACKGROUND_RULE,
    (match, prefix: string, indexText: string) => {
      const index = Number(indexText);
      const color =
        index === INVERTED_DEFAULT_COLOR
          ? colors.foreground
          : colors.ansi?.[index];
      const rgb = paletteRgb(color);
      if (rgb === undefined) return match;
      const alpha = terminalCellBackgroundAlpha(
        rgb,
        index === 0 || index === 8,
      );
      return alpha === undefined ? match : `${prefix}${rgbaCss(rgb, alpha)}`;
    },
  );
}

/**
 * xterm's WebGL rectangle renderer forces every cell background to opaque,
 * even when the theme colour carries alpha. Patch only the background pass so
 * text and selection rendering keep their normal colors.
 */
export function installCellBackgroundOpacity(addon: unknown): void {
  try {
    const renderer = (
      addon as {
        _renderer?: {
          _rectangleRenderer?: { value?: RectangleRenderer | null } | null;
        } | null;
      }
    )._renderer;
    const rectangles = renderer?._rectangleRenderer?.value;
    if (!rectangles || patchedRenderers.has(rectangles)) return;
    const original = rectangles._updateRectangle;
    if (typeof original !== "function") return;

    const originalUpdateBackgrounds = rectangles.updateBackgrounds;

    patchedRenderers.add(rectangles);
    const terminal = rectangles._terminal;
    if (typeof originalUpdateBackgrounds === "function" && terminal) {
      rectangles.updateBackgrounds = (model) => {
        if (surfaceMode() === "solid") {
          originalUpdateBackgrounds.call(rectangles, model);
          return;
        }
        const changes = trimModelTrailingBackgrounds(model, terminal);
        try {
          originalUpdateBackgrounds.call(rectangles, model);
        } finally {
          for (const [index, value] of changes) model.cells[index] = value;
        }
      };
    }
    rectangles._updateRectangle = (
      vertices,
      offset,
      fg,
      bg,
      startX,
      endX,
      y,
    ) => {
      original.call(rectangles, vertices, offset, fg, bg, startX, endX, y);
      if (surfaceMode() === "solid") return;

      const colorOffset = offset + 4;
      const rgb = vertexRgb(
        vertices.attributes[colorOffset],
        vertices.attributes[colorOffset + 1],
        vertices.attributes[colorOffset + 2],
      );
      const ansi = rectangles._themeService?.colors?.ansi;
      const paletteBlack = isBlackBackground(
        rgb,
        paletteRgb(ansi?.[0]),
        paletteRgb(ansi?.[8]),
      );
      const alpha = terminalCellBackgroundAlpha(rgb, paletteBlack);
      if (alpha !== undefined) vertices.attributes[offset + 7] = alpha;
    };
  } catch {}
}

function patchDomRenderer(renderer: DomRenderer): void {
  const prototype = Object.getPrototypeOf(renderer) as DomRenderer | null;
  if (!prototype || patchedDomRenderers.has(prototype)) return;
  const original = prototype._injectCss;
  if (typeof original !== "function") return;

  patchedDomRenderers.add(prototype);
  prototype._injectCss = function (
    this: DomRenderer,
    colors: ThemeColors,
  ): void {
    original.call(this, colors);
    const style = this._themeStyleElement;
    if (style) {
      style.textContent = rewriteInjectedBackgrounds(
        colors,
        style.textContent ?? "",
      );
    }
  };
}

function patchRowFactory(
  rowFactory: RowFactory,
  terminal: TerminalWithBuffer,
): void {
  rowFactory._teraxTerminal = terminal;
  const prototype = Object.getPrototypeOf(rowFactory) as RowFactory | null;
  if (!prototype || patchedRowFactories.has(prototype)) return;
  const originalAddStyle = prototype._addStyle;
  const originalCreateRow = prototype.createRow;

  patchedRowFactories.add(prototype);
  if (typeof originalCreateRow === "function") {
    prototype.createRow = function (
      this: RowFactory,
      lineData: BufferLine,
      ...args: unknown[]
    ): unknown {
      const terminalForRow = this._teraxTerminal;
      if (surfaceMode() !== "solid" && terminalForRow) {
        const trimColumn = trailingBackgroundTrimColumn(
          lineData,
          terminalForRow.cols,
        );
        if (trimColumn !== undefined) {
          const shortenedLine = new Proxy(lineData, {
            get(target, property) {
              if (property === "getNoBgTrimmedLength") return () => trimColumn;
              const value = Reflect.get(target, property);
              return typeof value === "function" ? value.bind(target) : value;
            },
          });
          return originalCreateRow.call(this, shortenedLine, ...args);
        }
      }
      return originalCreateRow.call(this, lineData, ...args);
    };
  }
  if (typeof originalAddStyle === "function") {
    prototype._addStyle = function (
      this: RowFactory,
      element: HTMLElement,
      style: string,
    ): void {
      if (surfaceMode() === "solid") {
        originalAddStyle.call(this, element, style);
        return;
      }
      const rgb = backgroundRgbFromStyle(style);
      if (rgb === undefined) {
        originalAddStyle.call(this, element, style);
        return;
      }
      const alpha = terminalCellBackgroundAlpha(rgb, false);
      if (alpha === undefined) {
        originalAddStyle.call(this, element, style);
        return;
      }
      originalAddStyle.call(
        this,
        element,
        `background-color:${rgbaCss(rgb, alpha)}`,
      );
    };
  }
}

/**
 * The DOM renderer writes truecolor backgrounds as inline styles and ANSI
 * backgrounds as generated classes, so both the row factory and the injected
 * stylesheet need the same alpha treatment as the WebGL rectangle pass.
 */
export function installCellBackgroundOpacityInDom(term: unknown): void {
  try {
    const renderService = (term as TerminalWithDomRenderer)._core
      ?._renderService;
    const renderer = renderService?._renderer?.value;
    if (!renderer) return;
    patchDomRenderer(renderer);
    if (renderer._rowFactory) {
      patchRowFactory(renderer._rowFactory, term as TerminalWithBuffer);
    }
    const colors = renderer._themeService?.colors;
    if (colors) renderer._injectCss?.(colors);
  } catch {}
}

export function refreshDomCellBackgrounds(term: unknown): void {
  try {
    const renderer = (term as TerminalWithDomRenderer)._core?._renderService
      ?._renderer?.value;
    const colors = renderer?._themeService?.colors;
    if (!renderer || !colors || typeof renderer._injectCss !== "function")
      return;
    renderer._injectCss(colors);
  } catch {}
}
