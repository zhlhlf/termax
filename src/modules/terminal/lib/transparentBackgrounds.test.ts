import { afterEach, describe, expect, it, vi } from "vitest";
import {
  backgroundRgbFromStyle,
  isBlackBackground,
  isDarkNeutralBackground,
  suppressOpaqueBlackBackgrounds,
  suppressOpaqueBlackBackgroundsInDom,
  vertexRgb,
} from "./transparentBackgrounds";

type FakeVertices = { attributes: Float32Array };

function fakeAddon(rgb: [number, number, number]) {
  const rectangles = {
    _themeService: {
      colors: {
        ansi: [{ rgba: 0x111111ff }, { rgba: 0x656565ff }],
      },
    },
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

function fakeDomTerm(rowFactory: unknown) {
  return {
    _core: {
      _renderService: { _renderer: { value: { _rowFactory: rowFactory } } },
    },
  };
}

describe("transparent terminal backgrounds", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("converts normalized vertex channels back to an RGB value", () => {
    expect(vertexRgb(0.25, 0.5, 1)).toBe(0x4080ff);
  });

  it("matches pure black, ANSI black and bright black", () => {
    expect(isBlackBackground(0x000000, 0x3f3f3f, 0x6e6e6e)).toBe(true);
    expect(isBlackBackground(0x3f3f3f, 0x3f3f3f, 0x6e6e6e)).toBe(true);
    expect(isBlackBackground(0x6e6e6e, 0x3f3f3f, 0x6e6e6e)).toBe(true);
  });

  it("leaves other ANSI backgrounds opaque", () => {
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

  it("clears black rectangle alpha while the surface is translucent", () => {
    vi.stubGlobal("document", {
      documentElement: { dataset: { appAlpha: "on" } },
    });
    const { addon } = fakeAddon([0, 0, 0]);

    suppressOpaqueBlackBackgrounds(addon);

    expect(draw(addon)).toBe(0);
  });

  it("keeps black rectangles opaque when the surface is solid", () => {
    vi.stubGlobal("document", {
      documentElement: { dataset: { appAlpha: "off" } },
    });
    const { addon } = fakeAddon([0, 0, 0]);

    suppressOpaqueBlackBackgrounds(addon);

    expect(draw(addon)).toBe(1);
  });

  it("keeps coloured rectangles opaque on a translucent surface", () => {
    vi.stubGlobal("document", {
      documentElement: { dataset: { appAlpha: "on" } },
    });
    const { addon } = fakeAddon([0.5, 0.2, 0.2]);

    suppressOpaqueBlackBackgrounds(addon);

    expect(draw(addon)).toBe(1);
  });

  it("clears near-black TUI fills on a translucent surface", () => {
    vi.stubGlobal("document", {
      documentElement: { dataset: { appAlpha: "on" } },
    });
    const { addon } = fakeAddon([0x1f / 255, 0x1f / 255, 0x1f / 255]);

    suppressOpaqueBlackBackgrounds(addon);

    expect(draw(addon)).toBe(0);
  });

  it("drops near-black truecolor fills in the DOM renderer", () => {
    vi.stubGlobal("document", {
      documentElement: { dataset: { appAlpha: "on" } },
    });
    const styles: string[] = [];
    class FakeRowFactory {
      _addStyle(_element: unknown, style: string) {
        styles.push(style);
      }
    }
    const rowFactory = new FakeRowFactory();

    suppressOpaqueBlackBackgroundsInDom(fakeDomTerm(rowFactory));
    rowFactory._addStyle(null, "background-color:#1f1f1f");
    rowFactory._addStyle(null, "background-color:#44475a");
    rowFactory._addStyle(null, "color:#ffffff");

    expect(styles).toEqual([
      "background-color:transparent",
      "background-color:#44475a",
      "color:#ffffff",
    ]);
  });
});
