import type { Terminal } from "@xterm/xterm";

// xterm's default separators, with ASCII `,` and `:` kept inside a word.
// ASCII `=` ends a double-clicked word, as do the full-width punctuation
// characters used by Chinese output (`\uFF1A`, `\uFF0C`).
export const TERMINAL_WORD_SEPARATOR =
  " ()[]{}\u005c'\u0022\u0060=\uFF1A\uFF0C";

export type WordRange = {
  readonly start: number;
  readonly length: number;
};

export type WordLine = {
  readonly length: number;
  readonly widthAt: (index: number) => number;
  readonly charsAt: (index: number) => string;
};

// xterm treats the zero-width trailing cell of a wide separator as part of the
// word, so its left scan skips the separator and keeps the text on its left.
// Trim the word back to the segment that contains the clicked cell.
export function trimWideSeparatorWord(
  result: WordRange | undefined,
  clickColumn: number,
  line: WordLine,
): WordRange | undefined {
  if (!result || result.length <= 0) return result;
  if (clickColumn < 0 || clickColumn >= line.length) return result;
  if (result.start < 0 || result.start + result.length > line.length) {
    return result;
  }

  let clickCol = clickColumn;
  if (line.widthAt(clickCol) === 0) clickCol--;
  if (clickCol < 0) return result;
  const clicked = line.charsAt(clickCol);
  if (clicked && TERMINAL_WORD_SEPARATOR.includes(clicked)) return result;

  let col = clickCol - 1;
  while (col >= 0) {
    const width = line.widthAt(col);
    if (width === 0) {
      col--;
      continue;
    }
    const chars = line.charsAt(col);
    if (chars && TERMINAL_WORD_SEPARATOR.includes(chars)) {
      if (width > 1) {
        const newStart = col + width;
        const end = result.start + result.length;
        if (newStart > result.start && newStart < end) {
          return { start: newStart, length: end - newStart };
        }
      }
      return result;
    }
    col--;
    if (width === 2) col--;
  }
  return result;
}

type WordCell = {
  getChars: () => string;
  getWidth: () => number;
};

type XtermBufferLine = {
  readonly length: number;
  getWidth: (index: number) => number;
  loadCell: (index: number, cell: WordCell) => WordCell;
};

type WordPosition = {
  start: number;
  length: number;
};

type SelectionService = {
  _getWordAt?: (
    coords: [number, number],
    allowWhitespaceOnlySelection: boolean,
    followWrappedLinesAbove?: boolean,
    followWrappedLinesBelow?: boolean,
  ) => WordPosition | undefined;
  _bufferService?: {
    buffer: {
      lines: {
        get: (index: number) => XtermBufferLine | undefined;
      };
    };
  };
  _workCell?: WordCell;
};

type TerminalWithSelection = {
  _core?: { _selectionService?: SelectionService };
};

const patchedServices = new WeakSet<object>();

function lineView(bufferLine: XtermBufferLine, workCell: WordCell): WordLine {
  return {
    length: bufferLine.length,
    widthAt: (index) => bufferLine.getWidth(index),
    charsAt: (index) => {
      bufferLine.loadCell(index, workCell);
      return workCell.getChars();
    },
  };
}

export function installTerminalWordSeparator(term: Terminal): void {
  const service = (term as unknown as TerminalWithSelection)._core
    ?._selectionService;
  const nativeGetWordAt = service?._getWordAt;
  if (!service || typeof nativeGetWordAt !== "function") return;
  if (patchedServices.has(service)) return;
  patchedServices.add(service);
  const original = nativeGetWordAt.bind(service);
  service._getWordAt = (
    coords,
    allowWhitespaceOnlySelection,
    followWrappedLinesAbove = true,
    followWrappedLinesBelow = true,
  ) => {
    const result = original(
      coords,
      allowWhitespaceOnlySelection,
      followWrappedLinesAbove,
      followWrappedLinesBelow,
    );
    const bufferLine = service._bufferService?.buffer.lines.get(coords[1]);
    const workCell = service._workCell;
    if (!bufferLine || !workCell) return result;
    return trimWideSeparatorWord(
      result,
      coords[0],
      lineView(bufferLine, workCell),
    );
  };
}
