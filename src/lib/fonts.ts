import { readFontBytes, writeFontBytes } from "./fontCache";
import {
  familyFromFileName,
  type ImportedFont,
  isSupportedFontFile,
} from "./importedFonts";

const NERD_FONT_CANDIDATES = [
  "JetBrainsMono Nerd Font",
  "JetBrainsMono Nerd Font Mono",
  "JetBrainsMonoNL Nerd Font",
  "FiraCode Nerd Font",
  "FiraCode Nerd Font Mono",
  "MesloLGS NF",
  "MesloLGM Nerd Font",
  "Hack Nerd Font",
  "Hack Nerd Font Mono",
  "CaskaydiaCove Nerd Font",
  "CaskaydiaMono Nerd Font",
  "Iosevka Nerd Font",
  "Iosevka Term Nerd Font",
  "SauceCodePro Nerd Font",
  "Hasklug Nerd Font",
];

const FALLBACK_CHAIN = '"JetBrains Mono", SFMono-Regular, Menlo, monospace';

export const BUNDLED_MONO_FONT_FAMILY = "JetBrains Mono";
export const TERMINAL_FONT_READY_EVENT = "terax://terminal-font-ready";

let detected: string | null = null;
let detectedList: string[] | null = null;
let monoReady: Promise<void> | null = null;
const loadedFaces = new Map<string, FontFace>();
const loadingImportedFonts = new Map<string, Promise<boolean>>();

export function ensureMonoFontsLoaded(): Promise<void> {
  if (monoReady) return monoReady;
  if (typeof document === "undefined" || !document.fonts?.load) {
    monoReady = Promise.resolve();
    return monoReady;
  }
  monoReady = Promise.allSettled([
    document.fonts.load('400 14px "JetBrains Mono"'),
    document.fonts.load('700 14px "JetBrains Mono"'),
  ]).then(() => undefined);
  return monoReady;
}

export function resolveFontFamily(userInput: string): string {
  const name = userInput.trim();
  if (!name) return detectMonoFontFamily();
  // A comma means the user gave a full stack; otherwise quote the single family.
  // Strip any quotes first so a stray quote can't produce a malformed token.
  const head = name.includes(",") ? name : `"${name.replace(/['"]/g, "")}"`;
  return `${head}, ${FALLBACK_CHAIN}`;
}

export function listInstalledMonoFontFamilies(): string[] {
  if (detectedList) return detectedList;
  if (typeof document === "undefined") return [];
  const context = document.createElement("canvas").getContext("2d");
  if (context) {
    const sample = "Wim0123\ue0a0\ue718";
    const fallbacks = ["monospace", "serif"];
    const widths = fallbacks.map((fallback) => {
      context.font = `16px ${fallback}`;
      return context.measureText(sample).width;
    });
    const found: string[] = [];
    for (const font of NERD_FONT_CANDIDATES) {
      if (
        fallbacks.some((fallback, index) => {
          context.font = `16px "${font}", ${fallback}`;
          return context.measureText(sample).width !== widths[index];
        })
      ) {
        found.push(font);
      }
    }
    detectedList = found;
    return found;
  }
  detectedList = [];
  return detectedList;
}

export function detectMonoFontFamily(): string {
  if (detected) return detected;
  const font = listInstalledMonoFontFamilies()[0];
  if (font) {
    detected = `"${font}", ${FALLBACK_CHAIN}`;
    return detected;
  }
  detected = FALLBACK_CHAIN;
  return detected;
}

export async function ensureImportedFontsLoaded(
  fonts: readonly ImportedFont[],
): Promise<void> {
  await Promise.all(fonts.map((font) => ensureImportedFontLoaded(font)));
}

export async function ensureImportedFontLoaded(
  font: ImportedFont,
): Promise<boolean> {
  const pending = loadingImportedFonts.get(font.family);
  if (pending) return pending;

  const task = (async () => {
    if (loadedFaces.has(font.family)) return true;
    const bytes = await readFontBytes(fontCacheKey(font.family));
    if (!bytes) return false;
    try {
      const face = await loadFontFace(font.family, bytes);
      if (face) notifyTerminalFontReady();
      return face !== null;
    } catch {
      return false;
    }
  })().finally(() => {
    loadingImportedFonts.delete(font.family);
  });
  loadingImportedFonts.set(font.family, task);
  return task;
}

const MAX_FONT_BYTES = 64 * 1024 * 1024;

export async function importLocalFontFile(file: File): Promise<ImportedFont> {
  if (!isSupportedFontFile(file.name)) {
    throw new Error("Unsupported font file");
  }
  if (file.size > MAX_FONT_BYTES) {
    throw new Error("Font file is too large");
  }
  const bytes = await file.arrayBuffer();
  if (bytes.byteLength === 0) {
    throw new Error("Empty font file");
  }
  const family = familyFromFileName(file.name);
  const cached = await writeFontBytes(fontCacheKey(family), bytes);
  if (!cached) {
    throw new Error("Could not store font file");
  }
  await loadFontFace(family, bytes);
  notifyTerminalFontReady();
  return { family, fileName: file.name };
}

function fontCacheKey(family: string): string {
  return `imported:${family}`;
}

async function loadFontFace(
  family: string,
  bytes: ArrayBuffer,
): Promise<FontFace | null> {
  if (typeof document === "undefined" || typeof FontFace === "undefined") {
    return null;
  }
  const face = new FontFace(family, bytes, {
    style: "normal",
    weight: "400",
    display: "swap",
  });
  await face.load();
  const previous = loadedFaces.get(family);
  if (previous) document.fonts.delete(previous);
  document.fonts.add(face);
  loadedFaces.set(family, face);
  return face;
}

function notifyTerminalFontReady(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(TERMINAL_FONT_READY_EVENT));
  }
}
