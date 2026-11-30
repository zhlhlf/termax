import { describe, expect, it } from "vitest";
import { selectionSpans } from "./selectionHighlight";

describe("selectionSpans", () => {
  it("returns one span for a selection inside a row", () => {
    expect(selectionSpans({ x: 2, y: 3 }, { x: 6, y: 3 }, 3, 80, 24)).toEqual([
      { row: 0, from: 2, to: 6 },
    ]);
  });

  it("fills the wrap rows and stops at the exclusive end column", () => {
    expect(selectionSpans({ x: 5, y: 1 }, { x: 4, y: 3 }, 0, 80, 24)).toEqual([
      { row: 1, from: 5, to: 80 },
      { row: 2, from: 0, to: 80 },
      { row: 3, from: 0, to: 4 },
    ]);
  });

  it("skips the trailing row when the selection ends at column zero", () => {
    expect(selectionSpans({ x: 10, y: 0 }, { x: 0, y: 2 }, 0, 80, 24)).toEqual([
      { row: 0, from: 10, to: 80 },
      { row: 1, from: 0, to: 80 },
    ]);
  });

  it("clips rows to the visible viewport", () => {
    expect(
      selectionSpans({ x: 0, y: 100 }, { x: 12, y: 102 }, 101, 80, 3),
    ).toEqual([
      { row: 0, from: 0, to: 80 },
      { row: 1, from: 0, to: 12 },
    ]);
  });

  it("normalizes selections dragged upward", () => {
    expect(selectionSpans({ x: 7, y: 4 }, { x: 3, y: 2 }, 0, 80, 24)).toEqual([
      { row: 2, from: 3, to: 80 },
      { row: 3, from: 0, to: 80 },
      { row: 4, from: 0, to: 7 },
    ]);
  });
});
