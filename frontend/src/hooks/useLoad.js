import { useCallback, useEffect, useRef, useState } from "react";
import { errorMessage } from "../api/client";

// Loads something for a page. `load` must be stable (useCallback or a module function).
export function useLoad(load, fallback = "Could not load this. Please try again.") {
  const [state, setState] = useState({ data: null, error: "" });
  // Only the newest request may answer.
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const request = ++latest.current;
    try {
      const data = await load();
      if (request === latest.current) setState({ data, error: "" });
    } catch (err) {
      if (request === latest.current) setState((s) => ({ ...s, error: errorMessage(err, fallback) }));
    }
  }, [load, fallback]);

  useEffect(() => {
    setState({ data: null, error: "" });
    reload();
  }, [reload]);

  return { ...state, reload };
}
