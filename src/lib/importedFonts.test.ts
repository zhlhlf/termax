import { describe, expect, it } from "vitest";
import {
  coerceImportedFonts,
  familyFromFileName,
  isSupportedFontFile,
  mergeImportedFont,
} from "./importedFonts";

describe("local font files", () => {
  it("accepts the supported font extensions", () => {
    expect(isSupportedFontFile("FiraCode-Regular.ttf")).toBe(true);
    expect(isSupportedFontFile("Cascadia.otf")).toBe(true);
    expect(isSupportedFontFile("Mono.WOFF2")).toBe(true);
    expect(isSupportedFontFile("notes.txt")).toBe(false);
  });

  it("derives a readable family from the file name", () => {
    expect(familyFromFileName("JetBrainsMonoNerdFont-Regular.ttf")).toBe(
      "JetBrainsMonoNerdFont Regular",
    );
    expect(familyFromFileName("C:/Fonts/Maple_Mono.otf")).toBe("Maple Mono");
    expect(familyFromFileName("Fancy, Mono.ttf")).toBe("Fancy Mono");
    expect(familyFromFileName(".hidden")).toBe(".hidden");
  });

  it("drops malformed imported font entries", () => {
    expect(
      coerceImportedFonts([
        { family: "  Fira Code  ", fileName: "FiraCode.ttf" },
        { family: "Fira Code", fileName: "duplicate.ttf" },
        { family: "" },
        null,
        "nope",
      ]),
    ).toEqual([{ family: "Fira Code", fileName: "FiraCode.ttf" }]);
    expect(coerceImportedFonts(undefined)).toEqual([]);
  });

  it("replaces an imported family instead of duplicating it", () => {
    const fonts = [
      { family: "Fira Code", fileName: "FiraCode-Regular.ttf" },
      { family: "Maple Mono", fileName: "MapleMono.ttf" },
    ];
    expect(
      mergeImportedFont(fonts, {
        family: "Fira Code",
        fileName: "FiraCode-Bold.ttf",
      }),
    ).toEqual([
      { family: "Fira Code", fileName: "FiraCode-Bold.ttf" },
      { family: "Maple Mono", fileName: "MapleMono.ttf" },
    ]);
  });
});
