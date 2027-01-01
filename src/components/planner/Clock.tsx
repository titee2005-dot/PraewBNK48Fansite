"use client";
import { useEffect, useState } from "react";
import { moment } from "./days";

// The seconds run here alone, so that the page around them rests in between.
export function Clock() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return <time>{moment(now)}</time>;
}
