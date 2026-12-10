// xterm's default separators plus the full-width colon used by Chinese output.
// ASCII `:` stays inside a word so URLs, drive letters and `key:value` remain
// whole, while double-clicking the left of a full-width colon stops before it.
export const TERMINAL_WORD_SEPARATOR = " ()[]{}\u005c',\u0022\u0060\uFF1A";
