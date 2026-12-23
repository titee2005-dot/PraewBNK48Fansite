"use client";
import { useEffect, useState } from "react";

export function useToday() {
  const [today, setToday] = useState("");
  useEffect(() => {
    const update = () =>
      setToday(new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10));
    const t = setTimeout(update, 0),
      i = setInterval(update, 60000);
    return () => {
      clearInterval(i);
      clearTimeout(t);
    };
  }, []);
  return today;
}
