import type { Tab } from "./useTabs";

/**
 * The label shown on a tab. A user-set custom name wins, then the last segment
 * of the cwd. Keeping this pure makes the "custom name survives a cd"
 * invariant testable without rendering the bar.
 */
export function labelFor(t: Tab): string {
  if (t.customTitle) return t.customTitle;
  if (!t.cwd) return t.title;
  const parts = t.cwd.split(/[\\/]/).filter(Boolean);
  return parts.length ? parts[parts.length - 1] : "/";
}
