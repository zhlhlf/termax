let xtermDiagnostics: (() => Record<string, unknown>) | null = null;

export function registerXtermDiagnostics(
  provider: () => Record<string, unknown>,
): void {
  xtermDiagnostics = provider;
}

export function readXtermDiagnostics(): Record<string, unknown> | null {
  return xtermDiagnostics?.() ?? null;
}
