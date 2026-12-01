import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CELL_BACKGROUND_OPACITY_DEFAULT,
  backgroundRgbFromStyle,
  installCellBackgroundOpacity,
  installCellBackgroundOpacityInDom,
  isBlackBackground,
  isDarkNeutralBackground,
  rewriteInjectedBackgrounds,
  setCellBackgroundOpacity,
  terminalCellBackgroundAlpha,
  trailingBackgroundTrimColumn,
  vertexRgb,
} from "./transparentBackgrounds";

type FakeVertices = { attributes: Float32Array };

const THEME_COLORS = {
  ansi: [
    { rgba: 0x111111ff },
    { rgba: 0x222222ff },
    { rgba: 0x333333ff },
    { rgba: 0x444444ff },
    { rgba: 0x44475aff },
    { rgba: 0x555555ff },
    { rgba: 0x666666ff },
    { rgba: 0x777777ff },
    { rgba: 0x656565ff },
  ],
  foreground: { rgba: 0xddddddee },
};

function fakeAddon(rgb: [number, number, number]) {
  const rectangles = {
    _themeService: { colors: THEME_COLORS },
    _updateRectangle(
      vertices: FakeVertices,
      offset: number,
      _fg: number,
      _bg: number,
      _startX: number,
      _endX: number,
      _y: number,
    ) {
      vertices.attributes[offset + 4] = rgb[0];
      vertices.attributes[offset + 5] = rgb[1];
      vertices.attributes[offset + 6] = rgb[2];
      vertices.attributes[offset + 7] = 1;
    },
  };
  const addon = {
    _renderer: { _rectangleRenderer: { value: rectangles } },
  };
  return { addon, rectangles };
}

function draw(addon: { _renderer: unknown }): number {
  const rectangles = (
    addon as {
      _renderer: {
        _rectangleRenderer: {
          value: { _updateRectangle: (...args: unknown[]) => void };
        };
      };
    }
  )._renderer._rectangleRenderer.value;
  const vertices: FakeVertices = { attributes: new Float32Array(8) };
  rectangles._updateRectangle(vertices, 0, 0, 0, 0, 1, 0);
  return vertices.attributes[7];
}

function stubMode(dataset: Record<string, string>): void {
  vi.stubGlobal("document", { documentElement: { dataset } });
}

type FakeCell = {
  chars: string;
  width?: number;
  bgDefault?: boolean;
};

function fakeLine(cells: FakeCell[]) {
  return {
    getCell(x: number) {
      const source = cells[x];
      if (!source) return undefined;
      return {
        getChars: () => source.chars,
        getWidth: () => source.width ?? 1,
        isBgDefault: () => source.bgDefault ?? true,
      };
    },
  };
}

describe("transparent terminal backgrounds", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    setCellBackgroundOpacity(CELL_BACKGROUND_OPACITY_DEFAULT);
  });

  it("converts normalized vertex channels back to an RGB value", () => {
    expect(vertexRgb(0.25, 0.5, 1)).toBe(0x4080ff);
  });

  it("matches pure black, ANSI black and bright black", () => {
    expect(isBlackBackground(0x000000, 0x3f3f3f, 0x6e6e6e)).toBe(true);
    expect(isBlackBackground(0x3f3f3f, 0x3f3f3f, 0x6e6e6e)).toBe(true);
    expect(isBlackBackground(0x6e6e6e, 0x3f3f3f, 0x6e6e6e)).toBe(true);
  });

  it("leaves other ANSI backgrounds out of the black match", () => {
    expect(isBlackBackground(0xc0392f, 0x3f3f3f, 0x6e6e6e)).toBe(false);
    expect(isBlackBackground(0xffffff, undefined, undefined)).toBe(false);
  });

  it("recognises neutral near-black fills but not tinted ones", () => {
    expect(isDarkNeutralBackground(0x1f1f1f)).toBe(true);
    expect(isDarkNeutralBackground(0x292929)).toBe(true);
    expect(isDarkNeutralBackground(0x3a3a3a)).toBe(true);
    expect(isDarkNeutralBackground(0x444444)).toBe(false);
    expect(isDarkNeutralBackground(0x44475a)).toBe(false);
    expect(isDarkNeutralBackground(0x656565)).toBe(false);
    expect(isDarkNeutralBackground(0xffffff)).toBe(false);
  });

  it("reads only six-digit inline background colours", () => {
    expect(backgroundRgbFromStyle("background-color:#1F1F1F")).toBe(0x1f1f1f);
    expect(backgroundRgbFromStyle("color:#ffffff")).toBeUndefined();
    expect(
      backgroundRgbFromStyle("background-color:rgba(0, 0, 0, 0)"),
    ).toBeUndefined();
  });

  it("trims edge-reaching backgrounds after the last visible character", () => {
    const line = fakeLine([
      { chars: "a", bgDefault: true },
      { chars: "p", bgDefault: false },
      { chars: "p", bgDefault: false },
      { chars: " ", bgDefault: false },
      { chars: " ", bgDefault: false },
    ]);

    expect(trailingBackgroundTrimColumn(line, 5)).toBe(3);
  });

  it("preserves full-row backgrounds that begin in the first column", () => {
    const line = fakeLine([
      { chars: "s", bgDefault: false },
      { chars: "t", bgDefault: false },
      { chars: " ", bgDefault: false },
      { chars: " ", bgDefault: false },
    ]);

    expect(trailingBackgroundTrimColumn(line, 4)).toBeUndefined();
  });

  it("ignores rows whose background does not reach the edge", () => {
    const line = fakeLine([
      { chars: "a", bgDefault: true },
      { chars: "p", bgDefault: false },
      { chars: "p", bgDefault: false },
      { chars: " ", bgDefault: true },
    ]);

    expect(trailingBackgroundTrimColumn(line, 4)).toBeUndefined();
  });

  it("keeps the width of wide characters when finding the trim point", () => {
    const line = fakeLine([
      { chars: "a", bgDefault: true },
      { chars: "ab", width: 2, bgDefault: false },
      { chars: "", width: 0, bgDefault: false },
      { chars: " ", bgDefault: false },
    ]);

    expect(trailingBackgroundTrimColumn(line, 4)).toBe(3);
  });

  it("keeps every cell background opaque on a solid surface", () => {
    stubMode({});
    setCellBackgroundOpacity(0.42);

    expect(terminalCellBackgroundAlpha(0x44475a, false)).toBeUndefined();
    expect(terminalCellBackgroundAlpha(0x1f1f1f, true)).toBeUndefined();
  });

  it("keeps coloured fills but clears probed black on app-alpha", () => {
    stubMode({ appAlpha: "on" });

    expect(terminalCellBackgroundAlpha(0x44475a, false)).toBeCloseTo(0.6, 5);
    expect(terminalCellBackgroundAlpha(0x1f1f1f, false)).toBe(0);
    expect(terminalCellBackgroundAlpha(0x111111, true)).toBe(0);
  });

  it("applies the configured opacity to every fill in image mode", () => {
    stubMode({ bgImage: "on" });
    setCellBackgroundOpacity(0.35);

    expect(terminalCellBackgroundAlpha(0x44475a, false)).toBeCloseTo(0.35, 5);
    expect(terminalCellBackgroundAlpha(0x000000, true)).toBeCloseTo(0.35, 5);
  });

  it("rewrites generated ANSI background classes without touching foregrounds", () => {
    stubMode({ appAlpha: "on" });
    const css =
      ".xterm-bg-0 { background-color: #111111; }" +
      ".xterm-bg-4 { background-color: #44475a; }" +
      ".xterm-fg-4 { color: #44475a; }";

    const rewritten = rewriteInjectedBackgrounds(THEME_COLORS, css);

    expect(rewritten).toContain(
      ".xterm-bg-0 { background-color: transparent; }",
    );
    expect(rewritten).toContain(
      ".xterm-bg-4 { background-color: rgba(68, 71, 90, 0.6); }",
    );
    expect(rewritten).toContain(".xterm-fg-4 { color: #44475a; }");
  });

  it("clears black rectangle alpha while the surface is translucent", () => {
    stubMode({ appAlpha: "on" });
    const { addon } = fakeAddon([0, 0, 0]);

    installCellBackgroundOpacity(addon);

    expect(draw(addon)).toBe(0);
  });

  it("keeps black rectangles opaque when the surface is solid", () => {
    stubMode({});
    const { addon } = fakeAddon([0, 0, 0]);

    installCellBackgroundOpacity(addon);

    expect(draw(addon)).toBe(1);
  });

  it("makes coloured rectangles translucent on a translucent surface", () => {
    stubMode({ appAlpha: "on" });
    const { addon } = fakeAddon([0.5, 0.2, 0.2]);

    installCellBackgroundOpacity(addon);

    expect(draw(addon)).toBeCloseTo(0.6, 5);
  });

  it("follows the configured opacity for coloured rectangles", () => {
    stubMode({ appAlpha: "on" });
    setCellBackgroundOpacity(0.25);
    const { addon } = fakeAddon([0.5, 0.2, 0.2]);

    installCellBackgroundOpacity(addon);

    expect(draw(addon)).toBeCloseTo(0.25, 5);
  });

  it("clears near-black TUI fills on a translucent surface", () => {
    stubMode({ appAlpha: "on" });
    const { addon } = fakeAddon([0x1f / 255, 0x1f / 255, 0x1f / 255]);

    installCellBackgroundOpacity(addon);

    expect(draw(addon)).toBe(0);
  });

  it("draws trimmed WebGL backgrounds and restores the render model", () => {
    stubMode({ appAlpha: "on" });
    const line = fakeLine([
      { chars: "a", bgDefault: true },
      { chars: "p", bgDefault: false },
      { chars: "p", bgDefault: false },
      { chars: " ", bgDefault: false },
      { chars: " ", bgDefault: false },
    ]);
    const terminal = {
      cols: 5,
      rows: 1,
      buffer: {
        active: { type: "normal", viewportY: 0, getLine: () => line },
      },
    };
    const green = 0x1000000;
    let drawn: number[] = [];
    const rectangles = {
      _terminal: terminal,
      _themeService: { colors: THEME_COLORS },
      _updateRectangle() {},
      updateBackgrounds(model: { cells: Uint32Array }) {
        drawn = Array.from({ length: 5 }, (_, x) => model.cells[x * 4 + 1]);
      },
    };
    const addon = { _renderer: { _rectangleRenderer: { value: rectangles } } };
    const cells = new Uint32Array(5 * 4);
    cells[5] = green;
    cells[9] = green;
    cells[13] = green;
    cells[17] = green;

    installCellBackgroundOpacity(addon);
    rectangles.updateBackgrounds({ cells });

    expect(drawn).toEqual([0, green, green, 0, 0]);
    expect(Array.from(cells)).toEqual([
      0,
      0,
      0,
      0,
      0,
      green,
      0,
      0,
      0,
      green,
      0,
      0,
      0,
      green,
      0,
      0,
      0,
      green,
      0,
      0,
    ]);
  });

  it("drops near-black truecolor fills in the DOM row factory", () => {
    stubMode({ appAlpha: "on" });
    const styles: string[] = [];
    class FakeRowFactory {
      _addStyle(_element: unknown, style: string) {
        styles.push(style);
      }
    }
    const rowFactory = new FakeRowFactory();
    const term = {
      _core: {
        _renderService: { _renderer: { value: { _rowFactory: rowFactory } } },
      },
    };

    installCellBackgroundOpacityInDom(term);
    rowFactory._addStyle(null, "background-color:#1f1f1f");
    rowFactory._addStyle(null, "background-color:#44475a");
    rowFactory._addStyle(null, "color:#ffffff");

    expect(styles).toEqual([
      "background-color:transparent",
      "background-color:rgba(68, 71, 90, 0.6)",
      "color:#ffffff",
    ]);
  });

  it("clamps DOM rows to the visible content before trailing fills", () => {
    stubMode({ appAlpha: "on" });
    let observedLength = 0;
    class FakeRowFactory {
      createRow(line: { getNoBgTrimmedLength: () => number }) {
        observedLength = line.getNoBgTrimmedLength();
        return [];
      }
      _addStyle(_element: unknown, _style: string) {}
    }
    const rowFactory = new FakeRowFactory();
    const line = Object.assign(
      fakeLine([
        { chars: "a", bgDefault: true },
        { chars: "p", bgDefault: false },
        { chars: "p", bgDefault: false },
        { chars: " ", bgDefault: false },
        { chars: " ", bgDefault: false },
      ]),
      { getNoBgTrimmedLength: () => 5 },
    );
    const term = {
      cols: 5,
      rows: 1,
      buffer: {
        active: { type: "normal", viewportY: 0, getLine: () => line },
      },
      _core: {
        _renderService: {
          _renderer: {
            value: {
              _rowFactory: rowFactory,
              _themeService: { colors: THEME_COLORS },
            },
          },
        },
      },
    };

    installCellBackgroundOpacityInDom(term);
    rowFactory.createRow(line);

    expect(observedLength).toBe(3);
  });

  it("rewrites the DOM renderer stylesheet once installed", () => {
    stubMode({ appAlpha: "on" });
    class FakeRowFactory {
      _addStyle(_element: unknown, _style: string) {}
    }
    class FakeDomRenderer {
      _themeStyleElement = { textContent: "" };
      _themeService = { colors: THEME_COLORS };
      _rowFactory = new FakeRowFactory();
      _injectCss() {
        this._themeStyleElement.textContent =
          ".xterm-bg-0 { background-color: #111111; }" +
          ".xterm-bg-4 { background-color: #44475a; }";
      }
    }
    const renderer = new FakeDomRenderer();
    const term = {
      _core: {
        _renderService: { _renderer: { value: renderer } },
      },
    };

    installCellBackgroundOpacityInDom(term);

    expect(renderer._themeStyleElement.textContent).toContain(
      ".xterm-bg-0 { background-color: transparent; }",
    );
    expect(renderer._themeStyleElement.textContent).toContain(
      ".xterm-bg-4 { background-color: rgba(68, 71, 90, 0.6); }",
    );
  });
});
