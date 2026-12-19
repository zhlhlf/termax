import { describe, expect, it } from "vitest";
import type { Terminal } from "@xterm/xterm";

import {
  installTerminalWordSeparator,
  TERMINAL_WORD_SEPARATOR,
  trimWideSeparatorWord,
  type WordLine,
} from "./wordSeparator";

function makeLine(
  cells: ReadonlyArray<{ chars: string; width: number }>,
): WordLine {
  return {
    length: cells.length,
    widthAt: (index) => cells[index]?.width ?? 0,
    charsAt: (index) => cells[index]?.chars ?? "",
  };
}

const char = (value: string) => ({ chars: value, width: 1 });
const wideComma = { chars: "\uFF0C", width: 2 };
const wideCommaTail = { chars: "", width: 0 };
const wideColon = { chars: "\uFF1A", width: 2 };
const wideColonTail = { chars: "", width: 0 };

describe("TERMINAL_WORD_SEPARATOR", () => {
  it("keeps backslashes as separators", () => {
    expect(TERMINAL_WORD_SEPARATOR).toContain(String.fromCharCode(92));
  });

  it("keeps ASCII commas and colons inside a word", () => {
    expect(TERMINAL_WORD_SEPARATOR).not.toContain(",");
    expect(TERMINAL_WORD_SEPARATOR).not.toContain(":");
  });

  it("breaks on ASCII equals so the right side is not selected", () => {
    expect(TERMINAL_WORD_SEPARATOR).toContain("=");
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

describe("trimWideSeparatorWord", () => {
  it("trims the left side when clicking after a full-width comma", () => {
    const line = makeLine([
      char("s"),
      char("d"),
      char("s"),
      char("f"),
      wideComma,
      wideCommaTail,
      char("s"),
      char("d"),
    ]);
    expect(trimWideSeparatorWord({ start: 0, length: 8 }, 6, line)).toEqual({
      start: 6,
      length: 2,
    });
  });

  it("keeps the left side when clicking before a full-width comma", () => {
    const line = makeLine([
      char("s"),
      char("d"),
      char("s"),
      char("f"),
      wideComma,
      wideCommaTail,
      char("s"),
      char("d"),
    ]);
    expect(trimWideSeparatorWord({ start: 0, length: 4 }, 0, line)).toEqual({
      start: 0,
      length: 4,
    });
  });

  it("trims to the nearest full-width separator", () => {
    const line = makeLine([
      char("a"),
      wideComma,
      wideCommaTail,
      char("b"),
      wideComma,
      wideCommaTail,
      char("c"),
    ]);
    expect(trimWideSeparatorWord({ start: 0, length: 7 }, 6, line)).toEqual({
      start: 6,
      length: 1,
    });
  });

  it("trims after a full-width colon too", () => {
    const line = makeLine([
      char("a"),
      wideColon,
      wideColonTail,
      char("b"),
    ]);
    expect(trimWideSeparatorWord({ start: 0, length: 4 }, 3, line)).toEqual({
      start: 3,
      length: 1,
    });
  });

  it("does not trim on ASCII comma or colon", () => {
    const line = makeLine([
      char("a"),
      char(","),
      char("b"),
      char(":"),
      char("c"),
    ]);
    expect(trimWideSeparatorWord({ start: 0, length: 5 }, 2, line)).toEqual({
      start: 0,
      length: 5,
    });
    expect(trimWideSeparatorWord({ start: 0, length: 5 }, 4, line)).toEqual({
      start: 0,
      length: 5,
    });
  });

  it("leaves a selection on a full-width separator unchanged", () => {
    const line = makeLine([char("a"), wideComma, wideCommaTail]);
    expect(trimWideSeparatorWord({ start: 1, length: 2 }, 1, line)).toEqual({
      start: 1,
      length: 2,
    });
  });
});

describe("installTerminalWordSeparator", () => {
  it("corrects the native word range through the selection service", () => {
    const cells = [
      char("s"),
      char("d"),
      char("s"),
      char("f"),
      wideComma,
      wideCommaTail,
      char("s"),
      char("d"),
    ];
    const workCell = {
      chars: "",
      width: 0,
      getChars() {
        return this.chars;
      },
      getWidth() {
        return this.width;
      },
    };
    const line = {
      length: cells.length,
      getWidth: (index: number) => cells[index]?.width ?? 0,
      loadCell: (index: number, cell: typeof workCell) => {
        const value = cells[index] ?? { chars: "", width: 0 };
        cell.chars = value.chars;
        cell.width = value.width;
        return cell;
      },
    };
    const service = {
      _getWordAt: (
        _coords: [number, number],
        _allowWhitespaceOnlySelection: boolean,
        _followWrappedLinesAbove = true,
        _followWrappedLinesBelow = true,
      ) => ({ start: 0, length: 8 }),
      _bufferService: { buffer: { lines: { get: () => line } } },
      _workCell: workCell,
    };
    const term = {
      _core: { _selectionService: service },
    } as unknown as Terminal;

    installTerminalWordSeparator(term);

    expect(service._getWordAt([6, 0], false)).toEqual({
      start: 6,
      length: 2,
    });
  });
});
