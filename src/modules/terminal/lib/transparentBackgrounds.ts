const RGB_MASK = 0xffffff;
const BLACK_RGB = 0x000000;
const DARK_BACKGROUND_MAX_CHANNEL = 0x40;
const DARK_BACKGROUND_MAX_SPREAD = 0x08;
const BACKGROUND_HEX_STYLE = /^background-color:#([0-9a-fA-F]{6})$/;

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
  _themeService?: {
    colors?: {
      ansi?: ReadonlyArray<{ rgba: number }>;
    };
  };
};

const patchedRenderers = new WeakSet<object>();
const patchedRowFactories = new WeakSet<object>();

function surfaceTransparent(): boolean {
  return (
    typeof document !== "undefined" &&
    document.documentElement.dataset.appAlpha === "on"
  );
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

export function shouldSuppressBackground(
  rgb: number,
  ansiBlack: number | undefined,
  ansiBrightBlack: number | undefined,
): boolean {
  return (
    isBlackBackground(rgb, ansiBlack, ansiBrightBlack) ||
    isDarkNeutralBackground(rgb)
  );
}

export function backgroundRgbFromStyle(style: string): number | undefined {
  const match = BACKGROUND_HEX_STYLE.exec(style);
  return match === null ? undefined : Number.parseInt(match[1], 16);
}

function paletteRgb(color: { rgba: number } | undefined): number | undefined {
  return color === undefined ? undefined : (color.rgba >>> 8) & RGB_MASK;
}

/**
 * xterm's WebGL rectangle renderer forces every cell background to opaque,
 * even when the theme color carries alpha. On a translucent surface that turns
 * ANSI black backgrounds into solid blocks. Patch only the background pass so
 * text and selection rendering keep their normal colors.
 */
export function suppressOpaqueBlackBackgrounds(addon: unknown): void {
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

    patchedRenderers.add(rectangles);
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
      if (!surfaceTransparent()) return;

      const colorOffset = offset + 4;
      const rgb = vertexRgb(
        vertices.attributes[colorOffset],
        vertices.attributes[colorOffset + 1],
        vertices.attributes[colorOffset + 2],
      );
      const ansi = rectangles._themeService?.colors?.ansi;
      if (
        shouldSuppressBackground(
          rgb,
          paletteRgb(ansi?.[0]),
          paletteRgb(ansi?.[8]),
        )
      ) {
        vertices.attributes[offset + 7] = 0;
      }
    };
  } catch {}
}

type RowFactory = {
  _addStyle?: (element: HTMLElement, style: string) => void;
};

type TerminalWithDomRenderer = {
  _core?: {
    _renderService?: {
      _renderer?: { value?: { _rowFactory?: RowFactory } | null } | null;
    } | null;
  } | null;
};

/**
 * The DOM renderer writes truecolor backgrounds as inline styles, so the
 * stylesheet cannot recognise near-black fills. Patch the row factory once per
 * prototype so every DOM renderer, including a later WebGL fallback, drops
 * those fills while the surface is translucent.
 */
export function suppressOpaqueBlackBackgroundsInDom(term: unknown): void {
  try {
    const renderService = (term as TerminalWithDomRenderer)._core
      ?._renderService;
    const rowFactory = renderService?._renderer?.value?._rowFactory;
    if (!rowFactory) return;
    const prototype = Object.getPrototypeOf(rowFactory) as RowFactory | null;
    if (!prototype || patchedRowFactories.has(prototype)) return;
    const original = prototype._addStyle;
    if (typeof original !== "function") return;

    patchedRowFactories.add(prototype);
    prototype._addStyle = function (
      this: RowFactory,
      element: HTMLElement,
      style: string,
    ) {
      const rgb = backgroundRgbFromStyle(style);
      if (
        rgb !== undefined &&
        surfaceTransparent() &&
        isDarkNeutralBackground(rgb)
      ) {
        original.call(this, element, "background-color:transparent");
        return;
      }
      original.call(this, element, style);
    };
  } catch {}
}
