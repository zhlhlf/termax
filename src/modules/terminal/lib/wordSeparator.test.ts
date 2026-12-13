import { describe, expect, it } from "vitest";

import { TERMINAL_WORD_SEPARATOR } from "./wordSeparator";

describe("TERMINAL_WORD_SEPARATOR", () => {
  it("keeps backslashes as separators", () => {
    expect(TERMINAL_WORD_SEPARATOR).toContain(String.fromCharCode(92));
  });

  it("keeps ASCII commas and colons inside a word", () => {
    expect(TERMINAL_WORD_SEPARATOR).not.toContain(",");
    expect(TERMINAL_WORD_SEPARATOR).not.toContain(":");
  });

  it("breaks on full-width punctuation so the right side is not selected", () => {
    expect(TERMINAL_WORD_SEPARATOR).toContain("\uFF1A");
    expect(TERMINAL_WORD_SEPARATOR).toContain("\uFF0C");
  });

  it("keeps whitespace, quotes and brackets as separators", () => {
    const expected = [" ", "(", ")", "[", "]", "{", "}", "'", "\u0022", "\u0060"];
    for (const char of expected) {
      expect(TERMINAL_WORD_SEPARATOR).toContain(char);
    }
  });
});
