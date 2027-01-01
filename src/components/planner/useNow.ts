"use client";
import { useCallback, useEffect, useState } from "react";

// The time, kept up to date while the page is open. Rounds begin, close and end on a full minute,
// so that is when it moves on.
export function useNow() {
  const [now, setNow] = useState(() => Date.now());
  const update = useCallback(() => setNow(Date.now()), []);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const wait = () => {
      timer = setTimeout(
        () => {
          update();
          wait();
        },
        60000 - (Date.now() % 60000) + 20,
      );
    };
    // A phone stops the clock of a page that is out of sight.
    const back = () => {
      clearTimeout(timer);
      update();
      wait();
    };
    wait();
    document.addEventListener("visibilitychange", back);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", back);
    };
  }, [update]);
  return now;
}
