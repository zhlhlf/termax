import { openExternalUrl } from "@/lib/external-link";

export function shouldOpenTerminalLink(
  event: Pick<MouseEvent, "ctrlKey" | "metaKey">,
): boolean {
  return event.ctrlKey || event.metaKey;
}

export function createTerminalLinkHandler(focus: () => void) {
  return {
    activate: (event: MouseEvent, uri: string) => {
      if (!shouldOpenTerminalLink(event)) return;
      void openExternalUrl(uri, focus);
    },
  };
}
