import { describe, expect, it } from "vitest";
import { terminalBackground } from "./terminalTheme";

describe("terminalBackground", () => {
  it("keeps the theme background when the app surface is opaque", () => {
    expect(terminalBackground("rgb(26, 27, 38)", false)).toBe(
      "rgb(26, 27, 38)",
    );
  });

  it("clears the canvas fill when the app surface is translucent", () => {
    expect(terminalBackground("rgb(26, 27, 38)", true)).toBe(
      "rgba(0, 0, 0, 0)",
    );
  });
});
