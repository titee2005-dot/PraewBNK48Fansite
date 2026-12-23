"use client";
import { useEffect, useState } from "react";
import { sayings } from "@/content/archive";
import "./sayings.css";

export function Sayings() {
  const [current, setCurrent] = useState(0);
  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (held || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(
      () => setCurrent((current + 1) % sayings.length),
      6000,
    );
    return () => clearTimeout(timer);
  }, [current, held]);
  return (
    <div
      className="sayings"
      role="group"
      aria-label="คำพูดของแพรว"
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      {/* All of them share one cell, so the card keeps its height. */}
      <div className="sayingsText">
        {sayings.map(({ text }, i) => (
          <blockquote key={text} data-shown={i === current}>
            {text}
          </blockquote>
        ))}
      </div>
      <div className="sayingsFoot">
        <a
          href={sayings[current].url}
          target="_blank"
          rel="noopener noreferrer"
        >
          {sayings[current].from}
        </a>
        <span>
          {sayings.map(({ text }, i) => (
            <button
              key={text}
              aria-label={"คำพูดที่ " + (i + 1)}
              aria-pressed={i === current}
              onClick={() => {
                setCurrent(i);
                setHeld(true);
              }}
            />
          ))}
        </span>
      </div>
    </div>
  );
}
