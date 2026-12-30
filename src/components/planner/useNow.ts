"use client";
import { useCallback, useEffect, useState } from "react";

// The time, kept up to date while the page is open.
export function useNow() {
  const [now, setNow] = useState(() => Date.now());
  const update = useCallback(() => setNow(Date.now()), []);
  useEffect(() => {
    const timer = setInterval(update, 30000);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, [update]);
  return [now, update] as const;
}
