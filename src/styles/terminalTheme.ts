import { readTerminalTokens } from "@/styles/tokens";

const TRANSPARENT_BACKGROUND = "rgba(0, 0, 0, 0)";

export function terminalBackground(
  base: string,
  appAlphaOn: boolean,
): string {
  return appAlphaOn ? TRANSPARENT_BACKGROUND : base;
}

function appAlphaSurface(): boolean {
  return (
    typeof document !== "undefined" &&
    document.documentElement.dataset.appAlpha === "on"
  );
}

export function buildTerminalTheme() {
  const t = readTerminalTokens();
  return {
    background: terminalBackground(t.background, appAlphaSurface()),
    foreground: t.foreground,
    cursor: t.cursor,
    cursorAccent: t.cursorAccent,
    selectionBackground: t.selection,
    black: t.ansiBlack,
    red: t.ansiRed,
    green: t.ansiGreen,
    yellow: t.ansiYellow,
    blue: t.ansiBlue,
    magenta: t.ansiMagenta,
    cyan: t.ansiCyan,
    white: t.ansiWhite,
    brightBlack: t.ansiBrightBlack,
    brightRed: t.ansiBrightRed,
    brightGreen: t.ansiBrightGreen,
    brightYellow: t.ansiBrightYellow,
    brightBlue: t.ansiBrightBlue,
    brightMagenta: t.ansiBrightMagenta,
    brightCyan: t.ansiBrightCyan,
    brightWhite: t.ansiBrightWhite,
  };
}
