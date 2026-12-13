import { useCallback, useEffect, useRef, useState } from "react";
import { toAppError } from "../utils/errors";

// Loads something for a page. `load` must be stable (useCallback or a module function).
// loading: nothing to show yet. refreshing: what is shown is being fetched again.
export function useLoad(load, context = "Couldn't load this") {
  const [state, setState] = useState({
    data: null,
    error: null,
    source: null,
    busy: true,
  });
  // Only the newest request may answer.
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const request = ++latest.current;
    setState((s) => ({ ...s, busy: true, error: s.data ? s.error : null }));
    try {
      const data = await load();
      if (request === latest.current)
        setState({ data, error: null, source: load, busy: false });
    } catch (err) {
      if (request !== latest.current) return;
      // Another day's or period's figures must not stay under this one's heading.
      setState((s) => ({
        data: s.source === load ? s.data : null,
        source: s.source,
        error: toAppError(err, context),
        busy: false,
      }));
    }
  }, [load, context]);

  useEffect(() => {
    reload();
  }, [reload]);

  // An offline failure tries again by itself once the connection is back.
  const offline = state.error?.kind === "offline";
  useEffect(() => {
    if (!offline) return undefined;
    window.addEventListener("online", reload);
    return () => window.removeEventListener("online", reload);
  }, [offline, reload]);

  const { data, error, busy } = state;
  return {
    data,
    error,
    loading: busy && !data,
    refreshing: busy && Boolean(data),
    reload,
  };
}
