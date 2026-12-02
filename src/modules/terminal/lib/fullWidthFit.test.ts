import { describe, expect, it } from "vitest";

import { fullWidthFitColumns } from "./rendererPool";

describe("fullWidthFitColumns", () => {
  it("uses the full container width without reserving a hidden scrollbar", () => {
    expect(
      fullWidthFitColumns({
        parentWidth: 800,
        paddingLeft: 0,
        paddingRight: 0,
        cellWidth: 10,
      }),
    ).toBe(80);
  });

  it("subtracts element padding and floors to whole cells", () => {
    expect(
      fullWidthFitColumns({
        parentWidth: 800,
        paddingLeft: 5,
        paddingRight: 5,
        cellWidth: 10,
      }),
    ).toBe(79);
  });

  it("never proposes fewer than two columns", () => {
    expect(
      fullWidthFitColumns({
        parentWidth: 5,
        paddingLeft: 0,
        paddingRight: 0,
        cellWidth: 10,
      }),
    ).toBe(2);
  });

  it("clamps negative available width to the minimum", () => {
    expect(
      fullWidthFitColumns({
        parentWidth: 4,
        paddingLeft: 10,
        paddingRight: 10,
        cellWidth: 10,
      }),
    ).toBe(2);
  });

  it("returns the minimum when the cell width is not positive", () => {
    expect(
      fullWidthFitColumns({
        parentWidth: 800,
        paddingLeft: 0,
        paddingRight: 0,
        cellWidth: 0,
      }),
    ).toBe(2);
  });
});
