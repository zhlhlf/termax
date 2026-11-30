export type ImportedFont = {
  family: string;
  fileName: string;
};

export const FONT_FILE_EXTENSIONS = [
  ".ttf",
  ".otf",
  ".woff",
  ".woff2",
] as const;

export function isSupportedFontFile(fileName: string): boolean {
  const lower = fileName.toLowerCase();
  return FONT_FILE_EXTENSIONS.some((extension) => lower.endsWith(extension));
}

export function familyFromFileName(fileName: string): string {
  const base = fileName.split(/[\\/]/).pop() ?? fileName;
  const dot = base.lastIndexOf(".");
  const stem = dot > 0 ? base.slice(0, dot) : base;
  const cleaned = stem
    .replace(/[_-]+/g, " ")
    .replace(/,+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned || "Imported Font";
}

export function coerceImportedFonts(value: unknown): ImportedFont[] {
  if (!Array.isArray(value)) return [];
  const fonts: ImportedFont[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    const family =
      typeof record.family === "string" ? record.family.trim() : "";
    if (!family || fonts.some((font) => font.family === family)) continue;
    const fileName =
      typeof record.fileName === "string" && record.fileName.trim()
        ? record.fileName.trim()
        : family;
    fonts.push({ family, fileName });
  }
  return fonts;
}

export function mergeImportedFont(
  fonts: readonly ImportedFont[],
  next: ImportedFont,
): ImportedFont[] {
  return [next, ...fonts.filter((font) => font.family !== next.family)];
}
