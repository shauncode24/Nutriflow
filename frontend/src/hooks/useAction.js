import { useCallback, useRef, useState } from "react";
import { toAppError } from "../utils/errors";

// Something that changes data: saving, adding, deleting.
// pending is false, or the key given to run(), so one row of a list can show it is busy.
export function useAction() {
  const [state, setState] = useState({ pending: false, error: null });
  const running = useRef(false);

  // Resolves to true when it worked. A second press while one is running does nothing.
  const run = useCallback(async (action, { key = true, context } = {}) => {
    if (running.current) return false;
    running.current = true;
    setState({ pending: key, error: null });
    try {
      await action();
      setState({ pending: false, error: null });
      return true;
    } catch (err) {
      setState({ pending: false, error: toAppError(err, context) });
      return false;
    } finally {
      running.current = false;
    }
  }, []);

  // For checks made in the browser.
  const fail = useCallback((error) => setState({ pending: false, error }), []);
  const reset = useCallback(
    () => setState((s) => (s.error ? { ...s, error: null } : s)),
    [],
  );

  return { run, fail, reset, ...state };
}
