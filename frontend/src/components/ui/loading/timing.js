import { useEffect, useRef, useState } from "react";

// Nothing for the first 200ms, so a fast answer does not flash; once shown, it stays at least 300ms.
export function useDelayed(active, delay = 200, hold = 300) {
  const [shown, setShown] = useState(false);
  const since = useRef(0);
  // Known during render, before the effect below has had a chance to cancel a timer.
  const latest = useRef(active);
  latest.current = active;

  useEffect(() => {
    if (active === shown) return undefined;
    const wait = active
      ? delay
      : Math.max(0, since.current + hold - Date.now());
    const timer = setTimeout(() => {
      // It finished just as the delay ran out: showing now would hide what has arrived.
      if (latest.current !== active) return;
      since.current = Date.now();
      setShown(active);
    }, wait);
    return () => clearTimeout(timer);
  }, [active, shown, delay, hold]);

  return shown;
}

// True once something has been going on for a long time.
export function useSlow(active, after = 8000) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    setSlow(false);
    if (!active) return undefined;
    const timer = setTimeout(() => setSlow(true), after);
    return () => clearTimeout(timer);
  }, [active, after]);
  return slow;
}
