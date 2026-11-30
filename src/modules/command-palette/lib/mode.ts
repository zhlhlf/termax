import type { TranslationKey } from "@/lib/i18n";
import type { PaletteMode } from "../types";

export type ParsedQuery = {
  mode: PaletteMode;
  term: string;
  raw: string;
};

const PREFIXES: ReadonlyArray<{ sigil: string; mode: PaletteMode }> = [
  { sigil: ">", mode: "history" },
  { sigil: "?", mode: "help" },
];

export function parseQuery(raw: string): ParsedQuery {
  for (const { sigil, mode } of PREFIXES) {
    if (raw.startsWith(sigil)) {
      return { mode, term: raw.slice(sigil.length).trim(), raw };
    }
  }
  return { mode: "commands", term: raw.trim(), raw };
}

export const MODE_HINTS: ReadonlyArray<{
  sigil: string;
  label: string;
  labelKey: TranslationKey;
}> = [
  { sigil: ">", label: "Search command history", labelKey: "palette.mode.history" },
];
