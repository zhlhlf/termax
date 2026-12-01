import type { en } from "./en";

/**
 * Simplified Chinese dictionary. Typed as `Record<keyof typeof en, string>`
 * so a missing or renamed key in `en` fails the type check.
 *
 * Conventions:
 *  - Brand names, model ids, provider names, theme names: left as-is.
 *  - `{placeholder}` tokens are kept verbatim.
 */
export const zhCN: Record<keyof typeof en, string> = {
  // ── 设置：顶部导航 ────────────────────────────────────────────────────
  "settings.tab.general": "通用",
  "settings.tab.themes": "主题",
  "settings.tab.shortcuts": "快捷键",
  "settings.tab.about": "关于",

  // ── 设置：通用 ────────────────────────────────────────────────────────
  "settings.general.title": "通用",
  "settings.general.description": "外观模式、终端与启动项。",
  "settings.general.appearance": "外观",
  "settings.general.appearance.system": "跟随系统",
  "settings.general.appearance.light": "浅色",
  "settings.general.appearance.dark": "深色",
  "settings.general.appearance.hint1": "主题、背景与自定义选项见",
  "settings.general.appearance.hint2": "标签页。",
  "settings.general.zoom": "缩放",
  "settings.general.zoom.level": "界面缩放比例",
  "settings.general.language": "语言",
  "settings.general.language.description":
    "界面语言。切换后立即在所有窗口生效。",
  "settings.general.headerSearch.title": "显示顶部搜索框",
  "settings.general.headerSearch.description":
    "在标题栏显示全局搜索框。关闭后可为标签页腾出更多空间。",
  "settings.general.terminal": "终端",
  "settings.general.renderer.title": "终端渲染器",
  "settings.general.renderer.description":
    "「自动」优先使用 WebGL，不可用时回退到 DOM。WebGL 更快，DOM 兼容性更好。对已打开的终端生效。",
  "settings.general.renderer.auto": "自动",
  "settings.general.renderer.webgl": "WebGL",
  "settings.general.renderer.dom": "DOM",
  "settings.general.screenReader.title": "屏幕阅读器支持",
  "settings.general.screenReader.description":
    "将终端输出暴露为无障碍文本。当输出区域获得焦点时，可用 Page Up / Page Down 浏览历史。",
  "settings.general.cursorBlink.title": "光标闪烁",
  "settings.general.cursorBlink.description":
    "让终端光标闪烁。默认关闭以降低空闲 CPU 占用，与 VS Code 和 macOS 终端一致。",
  "settings.general.cursorStyle.title": "光标样式",
  "settings.general.cursorStyle.description": "终端光标的形状。",
  "settings.general.cursorStyle.bar": "竖线",
  "settings.general.cursorStyle.block": "方块",
  "settings.general.cursorStyle.underline": "下划线",
  "settings.general.cellBackgroundOpacity.title": "单元格背景不透明度",
  "settings.general.cellBackgroundOpacity.description":
    "终端中带颜色的单元格背景（如文件列表高亮）的透明度。仅在窗口透明或使用背景图时生效。",
  "settings.general.fontFamily.title": "终端字体",
  "settings.general.fontFamily.description":
    "选择内置字体、已导入的字体文件、检测到的 Nerd Font，或输入自定义字体族。",
  "settings.general.fontFamily.placeholder": "例如 JetBrains Mono",
  "settings.general.fontFamily.auto": "自动检测",
  "settings.general.fontFamily.bundled": "JetBrains Mono（内置）",
  "settings.general.fontFamily.importedGroup": "已导入",
  "settings.general.fontFamily.systemGroup": "系统字体",
  "settings.general.fontFamily.custom": "自定义...",
  "settings.general.fontFamily.customTitle": "自定义字体族",
  "settings.general.fontFamily.customDescription":
    "已安装字体的名称，或逗号分隔的字体栈。",
  "settings.general.fontWeight.title": "字重",
  "settings.general.fontWeight.description": "终端字符的粗细。",
  "settings.general.fontWeight.normal": "常规",
  "settings.general.fontWeight.medium": "中等",
  "settings.general.fontWeight.semiBold": "半粗",
  "settings.general.fontWeight.bold": "粗体",
  "settings.general.fonts.title": "导入字体",
  "settings.general.fonts.description":
    "从本机选择 .ttf、.otf、.woff 或 .woff2 字体文件，导入后仅保存在本机。",
  "settings.general.fonts.import": "选择文件",
  "settings.general.fonts.importing": "导入中...",
  "settings.general.fonts.failed": "导入失败，请选择有效的字体文件。",
  "settings.general.fonts.restore": "恢复默认",
  "settings.general.shell.title": "内置终端 Shell",
  "settings.general.shell.description":
    "新建终端标签页使用的 Shell。已存在的标签页保持原有 Shell。",
  "settings.general.shell.descriptionWsl":
    "内置终端使用的 Shell。WSL 空间使用该发行版的登录 Shell。已存在的标签页保持原有 Shell。",
  "settings.general.shell.auto": "自动",
  "settings.general.workspaceEnv.title": "工作区环境",
  "settings.general.workspaceEnv.description":
    "新终端的运行位置：Windows 或某个 WSL 发行版。已有空间保持原设置；可在状态栏切换。",
  "settings.general.workspaceEnv.local": "Windows",
  "settings.general.workspaceEnv.unavailable": "{name}（不可用）",
  "settings.general.letterSpacing.title": "字距",
  "settings.general.letterSpacing.description":
    "字符之间的额外水平间距（像素）。使用负值可收紧 Nerd Fonts。",
  "settings.general.fontSize.title": "字号",
  "settings.general.fontSize.description": "终端文字大小。",
  "settings.general.scrollback.title": "回滚行数",
  "settings.general.scrollback.description":
    "每个终端保留的历史行数。数值越大占用内存越多（约 3 KB / 行）。",
  "settings.general.confirmClose.title": "结束运行中的进程前确认",
  "settings.general.confirmClose.description":
    "命令仍在运行时，关闭终端标签页或退出前先询问。",
  "settings.general.startup": "启动",
  "settings.general.autostart.title": "登录时启动",
  "settings.general.autostart.description": "登录系统时自动打开 Terax。",
  "settings.general.restoreWindow.title": "恢复窗口位置与大小",
  "settings.general.restoreWindow.description":
    "在下次启动时把主窗口恢复到上次的位置。",
  "settings.general.px": "{value} px",
  "settings.general.lines": "{n} 行",

  // ── 设置：主题 ────────────────────────────────────────────────────────
  "settings.themes.title": "主题",
  "settings.themes.description": "主题、背景图片与窗口透明度。",
  "settings.themes.theme": "主题",
  "settings.themes.import": "导入 .terax-theme",
  "settings.themes.removeTheme": "移除 {name}",
  "settings.themes.vibrancy.title": "窗口毛玻璃",
  "settings.themes.vibrancy.description":
    "让顶栏、状态栏和边槽呈现窗口后方的磨砂效果。面板保持不透明。",
  "settings.themes.background": "背景",
  "settings.themes.replaceImage": "替换图片",
  "settings.themes.chooseImage": "选择图片",
  "settings.themes.opacity": "不透明度",
  "settings.themes.frameOpacity": "窗口透明度",
  "settings.themes.frameOpacityHint":
    "仅在未设置背景图时生效。数值越低，桌面透出得越多。",
  "settings.themes.blur": "模糊",
  "settings.themes.error.notImage": "{file}：不是图片文件",
  "settings.themes.error.importFailed": "导入图片失败",
  "settings.themes.error.readFailed": "读取失败",

  // ── 设置：快捷键 ──────────────────────────────────────────────────────
  "settings.shortcuts.title": "快捷键",
  "settings.shortcuts.description": "查看并自定义键盘快捷键。",
  "settings.shortcuts.search": "搜索快捷键...",
  "settings.shortcuts.resetAll": "重置所有快捷键？",
  "settings.shortcuts.resetAll.description":
    "这会将你自定义的所有快捷键恢复为出厂默认。此操作无法撤销。",
  "settings.shortcuts.resetAllAction": "全部重置",
  "settings.shortcuts.cancel": "取消",
  "settings.shortcuts.resetToDefault": "重置为默认",
  "settings.shortcuts.clear": "清除快捷键",
  "settings.shortcuts.unassigned": "未分配",
  "settings.shortcuts.recording": "记录中...",
  "settings.shortcuts.recordingCancel": "（按 Esc 取消）",

  // ── 设置：关于 ────────────────────────────────────────────────────────
  "settings.about.title": "关于",
  "settings.about.build": "构建版本",
  "settings.about.bundleId": "Bundle ID",
  "settings.about.license": "许可证",
  "settings.about.sourceCode": "源代码",
  "settings.about.tagline": "开源终端模拟器",
  "settings.about.upToDate": "已是最新版本",
  "settings.about.checking": "检查中…",
  "settings.about.downloading": "下载中…",
  "settings.about.installVersion": "安装 v{version}",
  "settings.about.updateVersion": "更新到 v{version}",
  "settings.about.checkFailed": "检查失败 — 重试",
  "settings.about.restartToInstall": "重启以安装",
  "settings.about.checkForUpdates": "检查更新",
  "settings.about.viewOnGithub": "在 GitHub 上查看",
  "settings.about.reportIssue": "反馈问题",

  // ── 设置：通用（共享） ────────────────────────────────────────────────
  "settings.common.remove": "移除",

  // ── 快捷键标签（`shortcut.<id>`） ─────────────────────────────────────
  "shortcut.commandPalette.open": "打开命令面板",
  "shortcut.settings.open": "打开设置",
  "shortcut.tab.new": "新建标签页",
  "shortcut.tab.close": "关闭标签页或面板",
  "shortcut.pane.splitRight": "向右拆分面板",
  "shortcut.pane.splitDown": "向下拆分面板",
  "shortcut.pane.focusNext": "聚焦下一个面板",
  "shortcut.pane.focusPrev": "聚焦上一个面板",
  "shortcut.pane.swapLeft": "面板左移",
  "shortcut.pane.swapRight": "面板右移",
  "shortcut.pane.swapUp": "面板上移",
  "shortcut.pane.swapDown": "面板下移",
  "shortcut.terminal.clear": "清空终端",
  "shortcut.tab.next": "下一个标签页",
  "shortcut.tab.prev": "上一个标签页",
  "shortcut.tab.selectByIndex": "跳转到标签页 1–9",
  "shortcut.space.next": "下一个空间",
  "shortcut.space.prev": "上一个空间",
  "shortcut.space.overview": "打开空间",
  "shortcut.search.focus": "在标签页内查找",
  "shortcut.view.zoomIn": "放大",
  "shortcut.view.zoomOut": "缩小",
  "shortcut.view.zoomReset": "重置缩放",
  "shortcut.view.zenMode": "切换禅模式",

  // ── 快捷键分组 ────────────────────────────────────────────────────────
  "shortcutGroup.General": "通用",
  "shortcutGroup.Tabs": "标签页",
  "shortcutGroup.Spaces": "空间",
  "shortcutGroup.Panes": "面板",
  "shortcutGroup.Terminal": "终端",
  "shortcutGroup.View": "视图",
  "shortcutGroup.Search": "搜索",

  // ── 更新器 ────────────────────────────────────────────────────────────
  "updater.ready.title": "更新已就绪",
  "updater.downloading.title": "正在下载更新…",
  "updater.available.title": "Terax v{version} 可用",
  "updater.ready.body": "重启 Terax 以完成安装。",
  "updater.downloading.progress": "{percent}%（{size}）",
  "updater.manual.body":
    "你当前为 v{current}。选择你的发行版并运行命令，或从 GitHub 获取安装包。",
  "updater.available.body": "新版本已准备好安装。",
  "updater.copy": "复制",
  "updater.copied": "已复制",
  "updater.later": "稍后",
  "updater.installRestart": "安装并重启",
  "updater.downloadPackage": "下载安装包",

  // ── 顶栏 / 窗口控件 ───────────────────────────────────────────────────
  "header.settings.title": "设置",
  "header.commandPalette": "命令面板",
  "header.search.label": "搜索",
  "header.search.clear": "清除搜索",
  "header.window.minimize": "最小化",
  "header.window.maximize": "最大化",
  "header.window.restore": "还原",
  "header.window.close": "关闭",

  // ── 标签页 ────────────────────────────────────────────────────────────
  "tab.new": "新建标签页",
  "tab.rename": "重命名",
  "tab.renameAria": "重命名标签页",
  "tab.close": "关闭",
  "tab.closeAria": "关闭标签页",
  "tab.closeTabsToRight": "关闭右侧标签页",
  "tab.closeOtherTabs": "关闭其他标签页",
  "tab.title.shell": "shell",

  // ── 空间 ──────────────────────────────────────────────────────────────
  "spaces.title": "空间",
  "spaces.trigger": "空间",
  "spaces.trigger.shortcut": "空间 · {shortcut}",
  "spaces.new": "新建空间",
  "spaces.rename": "重命名空间",
  "spaces.delete": "删除空间",
  "spaces.newTab": "新建标签页",
  "spaces.expand": "展开",
  "spaces.collapse": "折叠",
  "spaces.dropToMove": "拖放到此处以移动",
  "spaces.noTabs": "无标签页",
  "spaces.closeTabAria": "关闭标签页",

  // ── 命令面板 ──────────────────────────────────────────────────────────
  "palette.title": "命令面板",
  "palette.description": "运行命令或切换主题。",
  "palette.placeholder.default": "输入命令，> 查看历史",
  "palette.placeholder.themes": "搜索主题...",
  "palette.placeholder.history": "搜索命令历史...",
  "palette.group.themes": "主题",
  "palette.group.history": "命令历史",
  "palette.group.searchModes": "搜索模式",
  "palette.back": "返回",
  "palette.noThemes": "无主题",
  "palette.noHistory": "无历史记录",
  "palette.openTerminalHistory": "打开终端以运行历史命令",
  "palette.searchFailed": "搜索失败",
  "palette.retry": "重试",
  "palette.searching": "正在搜索...",
  "palette.emptyHint": "未找到命令。输入 ? 查看搜索模式。",
  "palette.mode.history": "搜索命令历史",
  "palette.cmd.openSettings": "打开设置",
  "palette.cmd.changeTheme": "切换主题...",
  "palette.cmd.keyboardShortcuts": "键盘快捷键",
  "palette.cmd.spacesOverview": "空间：概览",
  "palette.cmd.newSpace": "新建空间",
  "palette.cmd.switchSpace": "切换到 {name}",
  "palette.cmd.newTerminal": "新建终端",
  "palette.cmd.closeTabOrPane": "关闭标签页或窗格",
  "palette.cmd.splitPaneRight": "向右拆分窗格",
  "palette.cmd.splitPaneDown": "向下拆分窗格",
  "palette.cmd.searchCommandHistory": "搜索命令历史",
  "palette.cmd.findInCurrentTab": "在当前标签页中查找",
  "palette.cmd.reason.noTerminalTab": "无终端标签页",
  "palette.cmd.reason.paneLimit": "窗格已达上限",
  "palette.cmd.reason.lastTab": "最后一个标签页",
  "palette.cmd.reason.currentSpace": "当前空间",
  "palette.cmd.reason.noSearchableView": "无可搜索的视图",

  // ── 工作台应用界面（关闭对话框） ─────────────────────────────────────
  "app.close.cancel": "取消",
  "app.close.closeAnyway": "仍然关闭",
  "app.close.quitAnyway": "仍然退出",
  "app.close.checking": "检查中...",
  "app.close.terminal.title": "关闭终端？",
  "app.close.terminal.body": "有进程正在运行。关闭此标签页将终止它。",
  "app.close.optOut": "不再询问有关运行中进程的问题",
  "app.close.tabsRight.title": "关闭右侧标签页",
  "app.close.otherTabs.title": "关闭其他标签页",
  "app.close.many.busyRightOne":
    "右侧标签页中有进程正在运行。关闭将终止它。仍要关闭吗？",
  "app.close.many.busyRightMany":
    "右侧标签页中有 {count} 个进程正在运行。关闭将终止它们。仍要关闭吗？",
  "app.close.many.busyOtherOne":
    "另一个标签页中有进程正在运行。关闭将终止它。仍要关闭吗？",
  "app.close.many.busyOtherMany":
    "其他标签页中有 {count} 个进程正在运行。关闭将终止它们。仍要关闭吗？",
  "app.close.quit.title": "退出 Terax？",
  "app.close.app.processOnly": "终端中仍有进程正在运行。退出将终止它。",

  // ── Command palette groups ──
  "palette.group.general": "通用",
  "palette.group.spaces": "空间",
  "palette.group.tabs": "标签页",
  "palette.group.panes": "窗格",
  "palette.group.search": "搜索",

  "terminal.outputPaused.title": "终端输出已暂停",
  "terminal.outputPaused.failed": "终端无法处理输出。请重新打开此终端以恢复。",
  "terminal.outputPaused.stalled": "正在等待终端连接。连接后将自动恢复传输。",
  "terminal.outputPaused.retry": "重试",
};
