import { DEFAULT_SPACE_ID, type Tab } from "@/modules/tabs/lib/useTabs";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { type RefObject, useEffect } from "react";
import { resolveControlContext } from "./lib/context";
import { createReadinessQueue } from "./lib/readiness";

type ControlError = {
  code: string;
  message: string;
};

type ControlRequest = {
  id: string;
  method: string;
  params: unknown;
  caller: {
    pane_id?: number;
  };
};

type FrontendResponse = {
  ok: boolean;
  result?: unknown;
  error?: ControlError;
};

type UseControlBridgeOptions = {
  ready: boolean;
  tabsRef: RefObject<Tab[]>;
  activeTabIdRef: RefObject<number>;
  activeSpaceIdRef: RefObject<string | null>;
};

class RequestError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

const setFrontendReady = createReadinessQueue((ready) =>
  invoke("control_frontend_ready", { ready }),
);

async function respond(
  requestId: string,
  response: FrontendResponse,
): Promise<void> {
  const delivered = await invoke<boolean>("control_respond", {
    requestId,
    response,
  });
  if (!delivered) {
    console.warn(`[terax] control response expired: ${requestId}`);
  }
}

export function useControlBridge({
  ready,
  tabsRef,
  activeTabIdRef,
  activeSpaceIdRef,
}: UseControlBridgeOptions): void {
  useEffect(() => {
    if (!ready) return;
    let disposed = false;
    let unlisten: (() => void) | undefined;

    const handleRequest = async (request: ControlRequest) => {
      try {
        const context = resolveControlContext(
          tabsRef.current ?? [],
          activeTabIdRef.current ?? 0,
          activeSpaceIdRef.current ?? DEFAULT_SPACE_ID,
          request.caller.pane_id,
        );
        if (request.method === "identify") {
          await respond(request.id, { ok: true, result: context });
          return;
        }
        throw new RequestError(
          "unknown_method",
          `unsupported frontend method '${request.method}'`,
        );
      } catch (error) {
        const responseError =
          error instanceof RequestError
            ? { code: error.code, message: error.message }
            : { code: "frontend_error", message: String(error) };
        await respond(request.id, { ok: false, error: responseError }).catch(
          (responseError) => {
            console.error("[terax] control response failed:", responseError);
          },
        );
      }
    };

    void listen<ControlRequest>("terax:control-request", (event) => {
      void handleRequest(event.payload);
    })
      .then((stop) => {
        if (disposed) {
          stop();
          return;
        }
        unlisten = stop;
        return setFrontendReady(true);
      })
      .catch((error) => {
        console.error("[terax] control bridge setup failed:", error);
      });

    return () => {
      disposed = true;
      unlisten?.();
      void setFrontendReady(false).catch((error) => {
        console.error("[terax] control bridge cleanup failed:", error);
      });
    };
  }, [ready, tabsRef, activeTabIdRef, activeSpaceIdRef]);
}
