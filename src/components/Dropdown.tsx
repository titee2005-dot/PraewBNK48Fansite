"use client";
import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import "./dropdown.css";

// A menu of glass that grows out of its own button.
export function Dropdown({
  label,
  value,
  options,
  change,
  name = (option) => option,
  align = "left",
  className = "",
}: {
  label: string;
  value: string;
  options: string[];
  change: (option: string) => void;
  name?: (option: string) => string;
  align?: "left" | "right";
  className?: string;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  // The option the drop of colour rests on.
  const [hot, setHot] = useState(value);
  const root = useRef<HTMLDivElement>(null),
    trigger = useRef<HTMLButtonElement>(null);
  const still = useReducedMotion();
  const spring = still
    ? { duration: 0 }
    : ({ type: "spring", stiffness: 420, damping: 32, mass: 0.8 } as const);
  useEffect(() => {
    if (!open) return;
    function outside(e: PointerEvent) {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  function show(next: boolean) {
    setHot(value);
    setOpen(next);
  }
  return (
    <div
      className={"dropdown " + className}
      data-align={align}
      ref={root}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.stopPropagation();
          setOpen(false);
          trigger.current?.focus();
        }
        if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
        e.preventDefault();
        if (!open) return show(true);
        const items = [
          ...root.current!.querySelectorAll<HTMLButtonElement>(
            ".dropdownMenu button",
          ),
        ];
        const at = items.indexOf(document.activeElement as HTMLButtonElement);
        const step = e.key === "ArrowDown" ? 1 : -1;
        items[
          e.key === "Home"
            ? 0
            : e.key === "End"
              ? items.length - 1
              : at < 0
                ? options.indexOf(value)
                : (at + step + items.length) % items.length
        ]?.focus();
      }}
    >
      <button
        type="button"
        ref={trigger}
        className="dropdownButton"
        aria-label={label + " " + name(value)}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => show(!open)}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={value}
            initial={{ opacity: 0, y: 9 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -9 }}
            transition={{ duration: still ? 0 : 0.22 }}
          >
            {name(value)}
          </motion.span>
        </AnimatePresence>
        <ChevronDown size={17} aria-hidden />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            id={id}
            className="dropdownMenu"
            role="group"
            aria-label={label}
            data-lenis-prevent
            initial={{ opacity: 0, scaleX: 0.72, scaleY: 0.3, y: -14 }}
            animate={{ opacity: 1, scaleX: 1, scaleY: 1, y: 0 }}
            exit={{
              opacity: 0,
              scaleX: 0.82,
              scaleY: 0.5,
              y: -12,
              transition: { duration: still ? 0 : 0.17, ease: "easeIn" },
            }}
            transition={
              still
                ? { duration: 0 }
                : {
                    type: "spring",
                    stiffness: 380,
                    damping: 25,
                    mass: 0.9,
                    opacity: { duration: 0.14 },
                  }
            }
          >
            {options.map((option, i) => (
              <motion.button
                type="button"
                key={option}
                aria-pressed={option === value}
                data-hot={option === hot}
                onPointerEnter={() => setHot(option)}
                onFocus={() => setHot(option)}
                onClick={() => {
                  change(option);
                  trigger.current?.focus({ preventScroll: true });
                  setOpen(false);
                }}
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: still ? 0 : 0.24,
                  delay: still ? 0 : 0.05 + Math.min(i, 8) * 0.028,
                }}
              >
                {option === hot && (
                  <motion.i
                    layoutId={id + "drop"}
                    transition={spring}
                    aria-hidden
                  />
                )}
                <span>{name(option)}</span>
                {option === value && (
                  <Check size={16} strokeWidth={2.6} aria-hidden />
                )}
              </motion.button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
