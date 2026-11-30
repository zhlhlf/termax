import type { ComponentProps } from "react";
import type { Tab } from "@/modules/tabs";
import { TerminalStack } from "@/modules/terminal";

type TerminalStackProps = ComponentProps<typeof TerminalStack>;

type Props = {
  tabs: Tab[];
  activeId: number;
  registerTerminalHandle: TerminalStackProps["registerHandle"];
  onSearchReady: TerminalStackProps["onSearchReady"];
  onCwd: TerminalStackProps["onCwd"];
  onExit: TerminalStackProps["onExit"];
  onFocusLeaf: TerminalStackProps["onFocusLeaf"];
};

export function WorkspaceSurface({
  tabs,
  activeId,
  registerTerminalHandle,
  onSearchReady,
  onCwd,
  onExit,
  onFocusLeaf,
}: Props) {
  return (
    <div className="relative h-full min-h-0 px-3 pt-2 pb-0.5">
      <TerminalStack
        tabs={tabs}
        activeId={activeId}
        registerHandle={registerTerminalHandle}
        onSearchReady={onSearchReady}
        onCwd={onCwd}
        onExit={onExit}
        onFocusLeaf={onFocusLeaf}
      />
    </div>
  );
}
