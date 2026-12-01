/**
 * Source-of-truth dictionary. `zh-CN` must satisfy this exact shape.
 * Flat dot-notation keys, grouped by area. Do not translate here.
 */
export const en = {
  // ── Settings: top-level navigation ────────────────────────────────────
  "settings.tab.general": "General",
  "settings.tab.themes": "Themes",
  "settings.tab.shortcuts": "Shortcuts",
  "settings.tab.about": "About",

  // ── Settings: General ─────────────────────────────────────────────────
  "settings.general.title": "General",
  "settings.general.description": "Mode, terminal, and startup.",
  "settings.general.appearance": "Appearance",
  "settings.general.appearance.system": "System",
  "settings.general.appearance.light": "Light",
  "settings.general.appearance.dark": "Dark",
  "settings.general.appearance.hint1":
    "For theme, background and customization, see the",
  "settings.general.appearance.hint2": "tab.",
  "settings.general.zoom": "Zoom",
  "settings.general.zoom.level": "UI zoom level",
  "settings.general.language": "Language",
  "settings.general.language.description":
    "Interface language. Applies immediately across all windows.",
  "settings.general.headerSearch.title": "Show top search bar",
  "settings.general.headerSearch.description":
    "Show the global search field in the title bar. Turn it off to give tabs more space.",
  "settings.general.terminal": "Terminal",
  "settings.general.renderer.title": "Terminal renderer",
  "settings.general.renderer.description":
    "Automatic uses WebGL when available and falls back to the DOM renderer. Choose WebGL for speed or DOM for graphics compatibility. Applies to open terminals.",
  "settings.general.renderer.auto": "Automatic",
  "settings.general.renderer.webgl": "WebGL",
  "settings.general.renderer.dom": "DOM",
  "settings.general.screenReader.title": "Screen reader support",
  "settings.general.screenReader.description":
    "Expose terminal output as accessible text. Page Up and Page Down browse history when the output region is focused.",
  "settings.general.cursorBlink.title": "Cursor blinking",
  "settings.general.cursorBlink.description":
    "Blink the terminal cursor. Off by default for lower idle CPU, matching VS Code and the macOS terminal.",
  "settings.general.cursorStyle.title": "Cursor style",
  "settings.general.cursorStyle.description": "Shape of the terminal cursor.",
  "settings.general.cursorStyle.bar": "Bar",
  "settings.general.cursorStyle.block": "Block",
  "settings.general.cursorStyle.underline": "Underline",
  "settings.general.cellBackgroundOpacity.title": "Cell background opacity",
  "settings.general.cellBackgroundOpacity.description":
    "Alpha of coloured terminal cell backgrounds, such as file-list highlights. Used when the window is translucent or a background image is set.",
  "settings.general.fontFamily.title": "Terminal font",
  "settings.general.fontFamily.description":
    "Choose the bundled font, an imported font file, a detected Nerd Font, or a custom family.",
  "settings.general.fontFamily.placeholder": "e.g. JetBrains Mono",
  "settings.general.fontFamily.auto": "Auto-detect",
  "settings.general.fontFamily.bundled": "JetBrains Mono (bundled)",
  "settings.general.fontFamily.importedGroup": "Imported",
  "settings.general.fontFamily.systemGroup": "System fonts",
  "settings.general.fontFamily.custom": "Custom...",
  "settings.general.fontFamily.customTitle": "Custom font family",
  "settings.general.fontFamily.customDescription":
    "Name of an installed font, or a comma-separated family stack.",
  "settings.general.fontWeight.title": "Font weight",
  "settings.general.fontWeight.description": "Thickness of terminal characters",
  "settings.general.fontWeight.normal": "Normal",
  "settings.general.fontWeight.medium": "Medium",
  "settings.general.fontWeight.semiBold": "Semi-Bold",
  "settings.general.fontWeight.bold": "Bold",
  "settings.general.fonts.title": "Import font",
  "settings.general.fonts.description":
    "Choose a .ttf, .otf, .woff, or .woff2 file from this computer. Imported fonts stay local.",
  "settings.general.fonts.import": "Choose file",
  "settings.general.fonts.importing": "Importing...",
  "settings.general.fonts.failed": "Import failed. Choose a valid font file.",
  "settings.general.fonts.restore": "Restore default",
  "settings.general.shell.title": "Integrated terminal shell",
  "settings.general.shell.description":
    "Shell for new terminal tabs. Existing tabs keep their shell.",
  "settings.general.shell.descriptionWsl":
    "Shell for the integrated terminal. WSL spaces use the distro login shell. Existing tabs keep their shell.",
  "settings.general.shell.auto": "Auto",
  "settings.general.workspaceEnv.title": "Workspace environment",
  "settings.general.workspaceEnv.description":
    "Where new terminals run: Windows or a WSL distro. Existing spaces keep theirs; switch any from the status bar.",
  "settings.general.workspaceEnv.local": "Windows",
  "settings.general.workspaceEnv.unavailable": "{name} (unavailable)",
  "settings.general.letterSpacing.title": "Letter spacing",
  "settings.general.letterSpacing.description":
    "Extra horizontal space between characters (px). Use negative values to tighten Nerd Fonts.",
  "settings.general.fontSize.title": "Font size",
  "settings.general.fontSize.description": "Terminal text size.",
  "settings.general.scrollback.title": "Scrollback",
  "settings.general.scrollback.description":
    "Lines of history kept per terminal. Higher uses more RAM (~3 KB / line).",
  "settings.general.confirmClose.title":
    "Confirm before killing a running process",
  "settings.general.confirmClose.description":
    "Ask before closing a terminal tab or quitting while a command is still running.",
  "settings.general.startup": "Startup",
  "settings.general.autostart.title": "Launch at login",
  "settings.general.autostart.description":
    "Open Terax automatically when you sign in.",
  "settings.general.restoreWindow.title": "Restore window position & size",
  "settings.general.restoreWindow.description":
    "Reopen the main window where you left it. Applies on next launch.",
  "settings.general.px": "{value} px",
  "settings.general.lines": "{n} lines",

  // ── Settings: Themes ──────────────────────────────────────────────────
  "settings.themes.title": "Themes",
  "settings.themes.description": "Theme, background image, and window transparency.",
  "settings.themes.theme": "Theme",
  "settings.themes.import": "Import .terax-theme",
  "settings.themes.removeTheme": "Remove {name}",
  "settings.themes.vibrancy.title": "Window vibrancy",
  "settings.themes.vibrancy.description":
    "Frost the header, status bar and gutters over what is behind the window. Panes stay solid.",
  "settings.themes.background": "Background",
  "settings.themes.replaceImage": "Replace image",
  "settings.themes.chooseImage": "Choose image",
  "settings.themes.opacity": "Opacity",
  "settings.themes.frameOpacity": "Window transparency",
  "settings.themes.frameOpacityHint":
    "Used only while no background image is set. Lower means more of the desktop shows through.",
  "settings.themes.blur": "Blur",
  "settings.themes.error.notImage": "{file}: not an image",
  "settings.themes.error.importFailed": "failed to import image",
  "settings.themes.error.readFailed": "failed to read",

  // ── Settings: Shortcuts ───────────────────────────────────────────────
  "settings.shortcuts.title": "Shortcuts",
  "settings.shortcuts.description": "View and customize keyboard shortcuts.",
  "settings.shortcuts.search": "Search shortcuts...",
  "settings.shortcuts.resetAll": "Reset all shortcuts?",
  "settings.shortcuts.resetAll.description":
    "This will revert all your custom keyboard shortcuts to their factory defaults. This action cannot be undone.",
  "settings.shortcuts.resetAllAction": "Reset All",
  "settings.shortcuts.cancel": "Cancel",
  "settings.shortcuts.resetToDefault": "Reset to default",
  "settings.shortcuts.clear": "Clear shortcut",
  "settings.shortcuts.unassigned": "Unassigned",
  "settings.shortcuts.recording": "Recording...",
  "settings.shortcuts.recordingCancel": "(Esc to cancel)",

  // ── Settings: About ───────────────────────────────────────────────────
  "settings.about.title": "About",
  "settings.about.build": "Build",
  "settings.about.bundleId": "Bundle ID",
  "settings.about.license": "License",
  "settings.about.sourceCode": "Source code",
  "settings.about.tagline": "Open-source terminal emulator",
  "settings.about.upToDate": "You're up to date",
  "settings.about.checking": "Checking…",
  "settings.about.downloading": "Downloading…",
  "settings.about.installVersion": "Install v{version}",
  "settings.about.updateVersion": "Update to v{version}",
  "settings.about.checkFailed": "Check failed — retry",
  "settings.about.restartToInstall": "Restart to install",
  "settings.about.checkForUpdates": "Check for updates",
  "settings.about.viewOnGithub": "View on GitHub",
  "settings.about.reportIssue": "Report an issue",


  // ── Settings: shared ──────────────────────────────────────────────────
  "settings.common.remove": "Remove",

  // ── Shortcut labels (values are i18n keys via `shortcut.<id>`) ────────
  "shortcut.commandPalette.open": "Open command palette",
  "shortcut.settings.open": "Open settings",
  "shortcut.tab.new": "New tab",
  "shortcut.tab.close": "Close tab or pane",
  "shortcut.pane.splitRight": "Split pane right",
  "shortcut.pane.splitDown": "Split pane down",
  "shortcut.pane.focusNext": "Focus next pane",
  "shortcut.pane.focusPrev": "Focus previous pane",
  "shortcut.pane.swapLeft": "Swap pane left",
  "shortcut.pane.swapRight": "Swap pane right",
  "shortcut.pane.swapUp": "Swap pane up",
  "shortcut.pane.swapDown": "Swap pane down",
  "shortcut.terminal.clear": "Clear terminal",
  "shortcut.tab.next": "Next tab",
  "shortcut.tab.prev": "Previous tab",
  "shortcut.tab.selectByIndex": "Jump to tab 1–9",
  "shortcut.space.next": "Next space",
  "shortcut.space.prev": "Previous space",
  "shortcut.space.overview": "Open spaces",
  "shortcut.search.focus": "Find in tab",
  "shortcut.view.zoomIn": "Zoom in",
  "shortcut.view.zoomOut": "Zoom out",
  "shortcut.view.zoomReset": "Reset zoom",
  "shortcut.view.zenMode": "Toggle zen mode",

  // ── Shortcut groups ───────────────────────────────────────────────────
  "shortcutGroup.General": "General",
  "shortcutGroup.Tabs": "Tabs",
  "shortcutGroup.Spaces": "Spaces",
  "shortcutGroup.Panes": "Panes",
  "shortcutGroup.Terminal": "Terminal",
  "shortcutGroup.View": "View",
  "shortcutGroup.Search": "Search",



  // ── Updater ───────────────────────────────────────────────────────────
  "updater.ready.title": "Update ready",
  "updater.downloading.title": "Downloading update…",
  "updater.available.title": "Terax v{version} is available",
  "updater.ready.body": "Restart Terax to finish installing.",
  "updater.downloading.progress": "{percent}% ({size})",
  "updater.manual.body":
    "You're on v{current}. Pick your distro and run the command, or grab the package from GitHub.",
  "updater.available.body": "A new version is ready to install.",
  "updater.copy": "Copy",
  "updater.copied": "Copied",
  "updater.later": "Later",
  "updater.installRestart": "Install & restart",
  "updater.downloadPackage": "Download package",

  // ── Header / window chrome ────────────────────────────────────────────
  "header.settings.title": "Settings",
  "header.commandPalette": "Command palette",
  "header.search.label": "Search",
  "header.search.clear": "Clear search",
  "header.window.minimize": "Minimize",
  "header.window.maximize": "Maximize",
  "header.window.restore": "Restore",
  "header.window.close": "Close",

  // ── Tabs ──────────────────────────────────────────────────────────────
  "tab.new": "New tab",
  "tab.rename": "Rename",
  "tab.renameAria": "Rename tab",
  "tab.close": "Close",
  "tab.closeAria": "Close tab",
  "tab.closeTabsToRight": "Close tabs to the right",
  "tab.closeOtherTabs": "Close other tabs",
  "tab.title.shell": "shell",

  // ── Spaces ────────────────────────────────────────────────────────────
  "spaces.title": "Spaces",
  "spaces.trigger": "Spaces",
  "spaces.trigger.shortcut": "Spaces · {shortcut}",
  "spaces.new": "New space",
  "spaces.rename": "Rename space",
  "spaces.delete": "Delete space",
  "spaces.newTab": "New tab",
  "spaces.expand": "Expand",
  "spaces.collapse": "Collapse",
  "spaces.dropToMove": "Drop to move here",
  "spaces.noTabs": "No tabs",
  "spaces.closeTabAria": "Close tab",

  // ── Command palette ───────────────────────────────────────────────────
  "palette.title": "Command Palette",
  "palette.description": "Run a command or switch theme.",
  "palette.placeholder.default": "Type a command, > for history",
  "palette.placeholder.themes": "Search themes...",
  "palette.placeholder.history": "Search command history...",
  "palette.group.themes": "Themes",
  "palette.group.history": "Command history",
  "palette.group.searchModes": "Search modes",
  "palette.back": "Back",
  "palette.noThemes": "No themes",
  "palette.noHistory": "No history",
  "palette.openTerminalHistory": "Open a terminal to run history",
  "palette.searchFailed": "Search failed",
  "palette.retry": "Retry",
  "palette.searching": "Searching...",
  "palette.emptyHint": "No commands found. Type ? to see search modes.",
  "palette.mode.history": "Search command history",
  "palette.cmd.openSettings": "Open settings",
  "palette.cmd.changeTheme": "Change theme...",
  "palette.cmd.keyboardShortcuts": "Keyboard shortcuts",
  "palette.cmd.spacesOverview": "Spaces: Overview",
  "palette.cmd.newSpace": "New Space",
  "palette.cmd.switchSpace": "Switch to {name}",
  "palette.cmd.newTerminal": "New terminal",
  "palette.cmd.closeTabOrPane": "Close tab or pane",
  "palette.cmd.splitPaneRight": "Split pane right",
  "palette.cmd.splitPaneDown": "Split pane down",
  "palette.cmd.searchCommandHistory": "Search command history",
  "palette.cmd.findInCurrentTab": "Find in current tab",
  "palette.cmd.reason.noTerminalTab": "No terminal tab",
  "palette.cmd.reason.paneLimit": "Pane limit",
  "palette.cmd.reason.lastTab": "Last tab",
  "palette.cmd.reason.currentSpace": "Current space",
  "palette.cmd.reason.noSearchableView": "No searchable view",

  // ── Workbench app chrome (close dialogs) ──────────────────────────────
  "app.close.cancel": "Cancel",
  "app.close.closeAnyway": "Close Anyway",
  "app.close.quitAnyway": "Quit Anyway",
  "app.close.checking": "Checking...",
  "app.close.terminal.title": "Close Terminal?",
  "app.close.terminal.body":
    "A process is running. Closing this tab will terminate it.",
  "app.close.optOut": "Don't ask again about running processes",
  "app.close.tabsRight.title": "Close Tabs to the Right",
  "app.close.otherTabs.title": "Close Other Tabs",
  "app.close.many.busyRightOne":
    "A process is running in a tab to the right. Closing will terminate it. Close anyway?",
  "app.close.many.busyRightMany":
    "{count} processes are running in tabs to the right. Closing will terminate them. Close anyway?",
  "app.close.many.busyOtherOne":
    "A process is running in another tab. Closing will terminate it. Close anyway?",
  "app.close.many.busyOtherMany":
    "{count} processes are running in other tabs. Closing will terminate them. Close anyway?",
  "app.close.quit.title": "Quit Terax?",
  "app.close.app.processOnly":
    "A process is still running in a terminal. Quitting will terminate it.",


  // ── Command palette groups ──
  "palette.group.general": "General",
  "palette.group.spaces": "Spaces",
  "palette.group.tabs": "Tabs",
  "palette.group.panes": "Panes",
  "palette.group.search": "Search",

  "terminal.outputPaused.title": "Terminal output paused",
  "terminal.outputPaused.failed":
    "The terminal could not process output. Reopen this terminal to recover.",
  "terminal.outputPaused.stalled":
    "Waiting for the terminal connection. Delivery will resume automatically.",
  "terminal.outputPaused.retry": "Retry",
} as const;
