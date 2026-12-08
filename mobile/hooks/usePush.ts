import { useCallback, useEffect, useState } from "react";
import { currentPushState, disablePush, enablePush, PushUiState } from "@/services/push";

export function usePush() {
  const [state, setState] = useState<PushUiState>("checking");

  useEffect(() => {
    let alive = true;
    currentPushState()
      .then((s) => alive && setState(s))
      .catch(() => alive && setState("error"));
    return () => {
      alive = false;
    };
  }, []);

  const turnOn = useCallback(async () => {
    setState("checking");
    setState(await enablePush());
  }, []);

  const turnOff = useCallback(async () => {
    await disablePush();
    setState("off");
  }, []);

  return { state, turnOn, turnOff };
}
