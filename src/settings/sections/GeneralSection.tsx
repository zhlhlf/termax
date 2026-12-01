import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import {
  BUNDLED_MONO_FONT_FAMILY,
  importLocalFontFile,
  listInstalledMonoFontFamilies,
} from "@/lib/fonts";
import {
  LANGUAGE_LABELS,
  LANGUAGES,
  type Language,
  type TranslationKey,
  useT,
} from "@/lib/i18n";
import { type ImportedFont, mergeImportedFont } from "@/lib/importedFonts";
import { cn } from "@/lib/utils";
import { usePreferencesStore } from "@/modules/settings/preferences";
import type { ThemePref } from "@/modules/settings/store";
import {
  setAutostart,
  setConfirmCloseRunningTerminal,
  setDefaultWorkspaceEnv,
  setLanguage,
  setRestoreWindowState,
  setShowHeaderSearch,
  setTerminalCellBackgroundOpacity,
  setTerminalCursorBlink,
  setTerminalCursorStyle,
  setTerminalFontFamily,
  setTerminalFontSize,
  setTerminalFontWeight,
  setTerminalImportedFonts,
  setTerminalLetterSpacing,
  setTerminalRenderer,
  setTerminalScreenReader,
  setTerminalScrollback,
  setTerminalShell,
  setZoomLevel,
  TERMINAL_FONT_SIZES,
  TERMINAL_SCROLLBACK_PRESETS,
} from "@/modules/settings/store";
import { useTheme } from "@/modules/theme";
import {
  ComputerIcon,
  Moon02Icon,
  Sun03Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { invoke } from "@tauri-apps/api/core";
import { disable, enable, isEnabled } from "@tauri-apps/plugin-autostart";
import { useEffect, useMemo, useRef, useState } from "react";
import { SectionHeader } from "../components/SectionHeader";
import { SettingRow } from "../components/SettingRow";

const APPEARANCE: {
  id: ThemePref;
  label: TranslationKey;
  icon: typeof ComputerIcon;
}[] = [
  {
    id: "system",
    label: "settings.general.appearance.system",
    icon: ComputerIcon,
  },
  { id: "light", label: "settings.general.appearance.light", icon: Sun03Icon },
  { id: "dark", label: "settings.general.appearance.dark", icon: Moon02Icon },
];

const TERMINAL_FONT_WEIGHTS = [
  { value: "normal", label: "settings.general.fontWeight.normal" },
  { value: "500", label: "settings.general.fontWeight.medium" },
  { value: "600", label: "settings.general.fontWeight.semiBold" },
  { value: "bold", label: "settings.general.fontWeight.bold" },
] as const satisfies readonly { value: string; label: TranslationKey }[];
const TERMINAL_CURSOR_STYLES = [
  { value: "bar", label: "settings.general.cursorStyle.bar" },
  { value: "block", label: "settings.general.cursorStyle.block" },
  { value: "underline", label: "settings.general.cursorStyle.underline" },
] as const satisfies readonly { value: string; label: TranslationKey }[];
const LETTER_SPACINGS = [-4, -3, -2, -1, 0, 1, 2, 3, 4] as const;

type ShellInfo = { name: string; path: string };
const SHELL_AUTO = "auto";
const ZOOM_MIN = 0.5;
const ZOOM_MAX = 2.0;
const ZOOM_STEP = 0.05;
export function GeneralSection() {
  const t = useT();
  const { mode, setMode } = useTheme();

  const language = usePreferencesStore((s) => s.language);
  const autostart = usePreferencesStore((s) => s.autostart);
  const restoreWindowState = usePreferencesStore((s) => s.restoreWindowState);
  const showHeaderSearch = usePreferencesStore((s) => s.showHeaderSearch);
  const terminalRenderer = usePreferencesStore((s) => s.terminalRenderer);
  const terminalScreenReader = usePreferencesStore(
    (s) => s.terminalScreenReader,
  );
  const terminalCursorBlink = usePreferencesStore((s) => s.terminalCursorBlink);
  const terminalCursorStyle = usePreferencesStore((s) => s.terminalCursorStyle);
  const terminalFontFamily = usePreferencesStore((s) => s.terminalFontFamily);
  const terminalFontWeight = usePreferencesStore((s) => s.terminalFontWeight);
  const terminalImportedFonts = usePreferencesStore(
    (s) => s.terminalImportedFonts,
  );
  const terminalShell = usePreferencesStore((s) => s.terminalShell);
  const [shells, setShells] = useState<ShellInfo[]>([]);
  const [wslDistros, setWslDistros] = useState<{ name: string }[]>([]);
  const defaultWorkspaceEnv = usePreferencesStore((s) => s.defaultWorkspaceEnv);
  const terminalLetterSpacing = usePreferencesStore(
    (s) => s.terminalLetterSpacing,
  );
  const terminalFontSize = usePreferencesStore((s) => s.terminalFontSize);
  const terminalScrollback = usePreferencesStore((s) => s.terminalScrollback);
  const terminalCellBackgroundOpacity = usePreferencesStore(
    (s) => s.terminalCellBackgroundOpacity,
  );
  const confirmCloseRunningTerminal = usePreferencesStore(
    (s) => s.confirmCloseRunningTerminal,
  );
  const zoomLevel = usePreferencesStore((s) => s.zoomLevel);
  useEffect(() => {
    let alive = true;
    void isEnabled()
      .then((on) => {
        if (!alive) return;
        if (on !== usePreferencesStore.getState().autostart) {
          void setAutostart(on);
        }
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    void invoke<ShellInfo[]>("pty_list_shells")
      .then(setShells)
      .catch(() => {});
    void invoke<{ name: string }[]>("wsl_list_distros")
      .then(setWslDistros)
      .catch(() => {});
  }, []);

  const onToggleAutostart = async (next: boolean) => {
    try {
      if (next) await enable();
      else await disable();
      await setAutostart(next);
    } catch (e) {
      console.error("autostart toggle failed", e);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <SectionHeader
        title={t("settings.general.title")}
        description={t("settings.general.description")}
      />

      <div className="flex flex-col gap-2">
        <Label>{t("settings.general.appearance")}</Label>
        <div className="grid grid-cols-3 gap-2">
          {APPEARANCE.map((o) => (
            <button
              key={o.id}
              type="button"
              onClick={() => setMode(o.id)}
              className={cn(
                "group flex h-20 flex-col items-center justify-center gap-1.5 rounded-lg border bg-card transition-all",
                mode === o.id
                  ? "border-foreground/60 ring-1 ring-foreground/20"
                  : "border-border/60 hover:border-border",
              )}
            >
              <HugeiconsIcon icon={o.icon} size={18} strokeWidth={1.5} />
              <span className="text-[11.5px]">{t(o.label)}</span>
            </button>
          ))}
        </div>
        <p className="text-[11px] text-muted-foreground">
          {t("settings.general.appearance.hint1")}{" "}
          <strong className="font-medium text-foreground">
            {t("settings.tab.themes")}
          </strong>{" "}
          {t("settings.general.appearance.hint2")}
        </p>
      </div>

      <SettingRow
        title={t("settings.general.language")}
        description={t("settings.general.language.description")}
      >
        <Select
          value={language}
          onValueChange={(v) => void setLanguage(v as Language)}
        >
          <SelectTrigger size="sm" className="h-8 w-40 text-[12px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {LANGUAGES.map((lang) => (
              <SelectItem key={lang} value={lang} className="text-[12px]">
                {LANGUAGE_LABELS[lang]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </SettingRow>

      <div className="flex flex-col gap-2">
        <Label>{t("settings.general.zoom")}</Label>
        <div className="flex flex-col gap-3 rounded-lg border border-border/60 p-3">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11.5px] text-muted-foreground">
              {t("settings.general.zoom.level")}
            </span>
            <span className="tabular-nums text-[11px] text-muted-foreground">
              {Math.round(zoomLevel * 100)}%
            </span>
          </div>
          <Slider
            value={[zoomLevel]}
            min={ZOOM_MIN}
            max={ZOOM_MAX}
            step={ZOOM_STEP}
            onValueChange={(v) => void setZoomLevel(v[0] ?? 1)}
          />
        </div>
      </div>

      <SettingRow
        title={t("settings.general.headerSearch.title")}
        description={t("settings.general.headerSearch.description")}
      >
        <Switch
          checked={showHeaderSearch}
          onCheckedChange={(value) => void setShowHeaderSearch(value)}
        />
      </SettingRow>

      <div className="flex flex-col gap-2">
        <Label>{t("settings.general.terminal")}</Label>
        <SettingRow
          title={t("settings.general.renderer.title")}
          description={t("settings.general.renderer.description")}
        >
          <Select
            value={terminalRenderer}
            onValueChange={(value) =>
              void setTerminalRenderer(
                value === "webgl" || value === "dom" ? value : "auto",
              )
            }
          >
            <SelectTrigger className="h-8 w-36 text-[12px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="auto">
                {t("settings.general.renderer.auto")}
              </SelectItem>
              <SelectItem value="webgl">
                {t("settings.general.renderer.webgl")}
              </SelectItem>
              <SelectItem value="dom">
                {t("settings.general.renderer.dom")}
              </SelectItem>
            </SelectContent>
          </Select>
        </SettingRow>
        <SettingRow
          title={t("settings.general.screenReader.title")}
          description={t("settings.general.screenReader.description")}
        >
          <Switch
            checked={terminalScreenReader}
            onCheckedChange={(value) => void setTerminalScreenReader(value)}
          />
        </SettingRow>
        <SettingRow
          title={t("settings.general.cursorBlink.title")}
          description={t("settings.general.cursorBlink.description")}
        >
          <Switch
            checked={terminalCursorBlink}
            onCheckedChange={(v) => void setTerminalCursorBlink(v)}
          />
        </SettingRow>
        <SettingRow
          title={t("settings.general.cursorStyle.title")}
          description={t("settings.general.cursorStyle.description")}
        >
          <Select
            value={terminalCursorStyle}
            onValueChange={(v) => void setTerminalCursorStyle(v)}
          >
            <SelectTrigger
              value={terminalCursorStyle}
              className="h-8 w-28 text-[12px]"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TERMINAL_CURSOR_STYLES.map((style) => (
                <SelectItem
                  key={style.value}
                  value={style.value}
                  className="text-[12px]"
                >
                  {t(style.label)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingRow>
        <SettingRow
          title={t("settings.general.cellBackgroundOpacity.title")}
          description={t(
            "settings.general.cellBackgroundOpacity.description",
          )}
        >
          <div className="flex w-52 items-center gap-2">
            <Slider
              className="flex-1"
              value={[terminalCellBackgroundOpacity]}
              min={0}
              max={1}
              step={0.05}
              onValueChange={(v) =>
                void setTerminalCellBackgroundOpacity(v[0] ?? 0.6)
              }
            />
            <span className="w-9 text-right text-[11px] tabular-nums text-muted-foreground">
              {Math.round(terminalCellBackgroundOpacity * 100)}%
            </span>
          </div>
        </SettingRow>
        <FontFamilyPicker
          value={terminalFontFamily}
          importedFonts={terminalImportedFonts}
          onCommit={(v) => void setTerminalFontFamily(v)}
        />
        <FontFileImport
          canRestore={terminalFontFamily !== ""}
          onImport={async (font) => {
            await setTerminalImportedFonts(
              mergeImportedFont(terminalImportedFonts, font),
            );
            await setTerminalFontFamily(font.family);
          }}
          onRestore={() => void setTerminalFontFamily("")}
        />
        <SettingRow
          title={t("settings.general.fontWeight.title")}
          description={t("settings.general.fontWeight.description")}
        >
          <Select
            value={terminalFontWeight}
            onValueChange={(v) => void setTerminalFontWeight(v)}
          >
            <SelectTrigger
              value={terminalFontWeight}
              className="h-8 w-28 text-[12px]"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TERMINAL_FONT_WEIGHTS.map((w) => (
                <SelectItem
                  key={w.value}
                  value={w.value}
                  className="text-[12px]"
                >
                  {t(w.label)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingRow>
        <SettingRow
          title={t("settings.general.shell.title")}
          description={
            wslDistros.length > 0
              ? t("settings.general.shell.descriptionWsl")
              : t("settings.general.shell.description")
          }
        >
          <Select
            value={terminalShell || SHELL_AUTO}
            onValueChange={(v) =>
              void setTerminalShell(v === SHELL_AUTO ? "" : v)
            }
          >
            <SelectTrigger
              value={terminalShell || SHELL_AUTO}
              className="h-8 w-40 text-[12px]"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={SHELL_AUTO} className="text-[12px]">
                {t("settings.general.shell.auto")}
              </SelectItem>
              {shells.map((s) => (
                <SelectItem key={s.path} value={s.path} className="text-[12px]">
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingRow>
        {(wslDistros.length > 0 || defaultWorkspaceEnv !== "local") && (
          <SettingRow
            title={t("settings.general.workspaceEnv.title")}
            description={t("settings.general.workspaceEnv.description")}
          >
            <Select
              value={defaultWorkspaceEnv}
              onValueChange={(v) => void setDefaultWorkspaceEnv(v)}
            >
              <SelectTrigger
                value={defaultWorkspaceEnv}
                className="h-8 w-40 text-[12px]"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="local" className="text-[12px]">
                  {t("settings.general.workspaceEnv.local")}
                </SelectItem>
                {wslDistros.map((d) => (
                  <SelectItem
                    key={d.name}
                    value={`wsl:${d.name}`}
                    className="text-[12px]"
                  >
                    WSL: {d.name}
                  </SelectItem>
                ))}
                {defaultWorkspaceEnv.startsWith("wsl:") &&
                  !wslDistros.some(
                    (d) => `wsl:${d.name}` === defaultWorkspaceEnv,
                  ) && (
                    <SelectItem
                      value={defaultWorkspaceEnv}
                      className="text-[12px]"
                    >
                      {t("settings.general.workspaceEnv.unavailable", {
                        name: defaultWorkspaceEnv.slice("wsl:".length),
                      })}
                    </SelectItem>
                  )}
              </SelectContent>
            </Select>
          </SettingRow>
        )}
        <SettingRow
          title={t("settings.general.letterSpacing.title")}
          description={t("settings.general.letterSpacing.description")}
        >
          <Select
            value={String(terminalLetterSpacing)}
            onValueChange={(v) => void setTerminalLetterSpacing(Number(v))}
          >
            <SelectTrigger size="sm" className="h-8 w-28 text-[12px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LETTER_SPACINGS.map((v) => (
                <SelectItem key={v} value={String(v)} className="text-[12px]">
                  {t("settings.general.px", { value: v > 0 ? `+${v}` : v })}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingRow>
        <SettingRow
          title={t("settings.general.fontSize.title")}
          description={t("settings.general.fontSize.description")}
        >
          <Select
            value={String(terminalFontSize)}
            onValueChange={(v) => void setTerminalFontSize(Number(v))}
          >
            <SelectTrigger size="sm" className="h-8 w-28 text-[12px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TERMINAL_FONT_SIZES.map((size) => (
                <SelectItem
                  key={size}
                  value={String(size)}
                  className="text-[12px]"
                >
                  {t("settings.general.px", { value: size })}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingRow>
        <SettingRow
          title={t("settings.general.scrollback.title")}
          description={t("settings.general.scrollback.description")}
        >
          <Select
            value={String(terminalScrollback)}
            onValueChange={(v) => void setTerminalScrollback(Number(v))}
          >
            <SelectTrigger size="sm" className="h-8 w-36 text-[12px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TERMINAL_SCROLLBACK_PRESETS.map((lines) => (
                <SelectItem
                  key={lines}
                  value={String(lines)}
                  className="text-[12px]"
                >
                  {t("settings.general.lines", {
                    n: lines.toLocaleString(),
                  })}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingRow>
        <SettingRow
          title={t("settings.general.confirmClose.title")}
          description={t("settings.general.confirmClose.description")}
        >
          <Switch
            checked={confirmCloseRunningTerminal}
            onCheckedChange={(v) => void setConfirmCloseRunningTerminal(v)}
          />
        </SettingRow>
      </div>

      <div className="flex flex-col gap-2">
        <Label>{t("settings.general.startup")}</Label>
        <div className="flex flex-col gap-2">
          <SettingRow
            title={t("settings.general.autostart.title")}
            description={t("settings.general.autostart.description")}
          >
            <Switch
              checked={autostart}
              onCheckedChange={(v) => void onToggleAutostart(v)}
            />
          </SettingRow>
          <SettingRow
            title={t("settings.general.restoreWindow.title")}
            description={t("settings.general.restoreWindow.description")}
          >
            <Switch
              checked={restoreWindowState}
              onCheckedChange={(v) => void setRestoreWindowState(v)}
            />
          </SettingRow>
        </div>
      </div>
    </div>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-[11px] font-medium tracking-tight text-muted-foreground">
      {children}
    </span>
  );
}

const AUTO_FONT_VALUE = "__auto__";
const CUSTOM_FONT_VALUE = "__custom__";

function FontFamilyPicker({
  value,
  importedFonts,
  onCommit,
}: {
  value: string;
  importedFonts: ImportedFont[];
  onCommit: (v: string) => void;
}) {
  const t = useT();
  const [systemFonts] = useState(() => listInstalledMonoFontFamilies());
  const [customRequested, setCustomRequested] = useState(false);
  const [draft, setDraft] = useState(value);

  const known = useMemo(
    () =>
      new Set<string>([
        "",
        BUNDLED_MONO_FONT_FAMILY,
        ...importedFonts.map((font) => font.family),
        ...systemFonts,
      ]),
    [importedFonts, systemFonts],
  );

  useEffect(() => {
    setDraft(value);
  }, [value]);

  useEffect(() => {
    if (known.has(value)) setCustomRequested(false);
  }, [known, value]);

  const isCustom = customRequested || (value !== "" && !known.has(value));
  const selected =
    value === "" ? AUTO_FONT_VALUE : isCustom ? CUSTOM_FONT_VALUE : value;

  const onSelect = (next: string) => {
    if (next === AUTO_FONT_VALUE) {
      setCustomRequested(false);
      onCommit("");
      return;
    }
    if (next === CUSTOM_FONT_VALUE) {
      setCustomRequested(true);
      return;
    }
    setCustomRequested(false);
    onCommit(next);
  };

  // Commit (and trim) only on blur/Enter so a trailing space can be typed
  // mid-edit, e.g. "JetBrains Mono ".
  const commit = () => {
    const next = draft.trim();
    if (next !== draft) setDraft(next);
    if (next === "") setCustomRequested(false);
    if (next !== value) onCommit(next);
  };

  return (
    <>
      <SettingRow
        title={t("settings.general.fontFamily.title")}
        description={t("settings.general.fontFamily.description")}
      >
        <Select value={selected} onValueChange={onSelect}>
          <SelectTrigger size="sm" className="h-8 w-44 text-[12px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={AUTO_FONT_VALUE}>
              {t("settings.general.fontFamily.auto")}
            </SelectItem>
            <SelectItem value={BUNDLED_MONO_FONT_FAMILY}>
              {t("settings.general.fontFamily.bundled")}
            </SelectItem>
            {importedFonts.length > 0 ? (
              <SelectGroup>
                <SelectLabel>
                  {t("settings.general.fontFamily.importedGroup")}
                </SelectLabel>
                {importedFonts.map((font) => (
                  <SelectItem key={font.family} value={font.family}>
                    {font.family}
                  </SelectItem>
                ))}
              </SelectGroup>
            ) : null}
            {systemFonts.length > 0 ? (
              <SelectGroup>
                <SelectLabel>
                  {t("settings.general.fontFamily.systemGroup")}
                </SelectLabel>
                {systemFonts.map((font) => (
                  <SelectItem key={font} value={font}>
                    {font}
                  </SelectItem>
                ))}
              </SelectGroup>
            ) : null}
            <SelectItem value={CUSTOM_FONT_VALUE}>
              {t("settings.general.fontFamily.custom")}
            </SelectItem>
          </SelectContent>
        </Select>
      </SettingRow>
      {isCustom ? (
        <SettingRow
          title={t("settings.general.fontFamily.customTitle")}
          description={t("settings.general.fontFamily.customDescription")}
        >
          <input
            type="text"
            value={draft}
            placeholder={t("settings.general.fontFamily.placeholder")}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
            }}
            className="h-8 w-48 rounded-md border border-border bg-background px-2.5 text-[12px] outline-none focus:border-foreground/40"
          />
        </SettingRow>
      ) : null}
    </>
  );
}

function FontFileImport({
  canRestore,
  onImport,
  onRestore,
}: {
  canRestore: boolean;
  onImport: (font: ImportedFont) => Promise<void>;
  onRestore: () => void;
}) {
  const t = useT();
  const inputRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);
  const [failed, setFailed] = useState(false);

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setImporting(true);
    setFailed(false);
    try {
      const font = await importLocalFontFile(file);
      await onImport(font);
    } catch {
      setFailed(true);
    } finally {
      setImporting(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <SettingRow
      title={t("settings.general.fonts.title")}
      description={t("settings.general.fonts.description")}
    >
      <div className="flex flex-col items-end gap-1">
        <div className="flex items-center gap-1.5">
          <input
            ref={inputRef}
            type="file"
            accept=".ttf,.otf,.woff,.woff2,font/ttf,font/otf,font/woff,font/woff2"
            className="hidden"
            onChange={(event) => void onFile(event.target.files?.[0])}
          />
          <Button
            size="sm"
            variant="outline"
            disabled={importing}
            onClick={() => {
              setFailed(false);
              inputRef.current?.click();
            }}
          >
            {importing ? (
              <>
                <Spinner className="size-3" />
                {t("settings.general.fonts.importing")}
              </>
            ) : (
              t("settings.general.fonts.import")
            )}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={!canRestore || importing}
            onClick={onRestore}
          >
            {t("settings.general.fonts.restore")}
          </Button>
        </div>
        {failed ? (
          <span className="text-[10px] text-destructive">
            {t("settings.general.fonts.failed")}
          </span>
        ) : null}
      </div>
    </SettingRow>
  );
}
