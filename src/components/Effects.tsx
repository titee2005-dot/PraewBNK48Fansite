"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  type ReactNode,
  type RefObject,
} from "react";
import type Lenis from "lenis";
import { sections } from "@/content/site";

const ScrollContext = createContext<RefObject<Lenis | null>>({ current: null });

// Smooth wheel scrolling for a mouse. Touch and reduced motion keep native scrolling.
export function SmoothScroll({ children }: { children: ReactNode }) {
  const scroller = useRef<Lenis>(null);
  useEffect(() => {
    if (
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !matchMedia("(pointer:fine)").matches
    )
      return;
    let ended = false;
    import("lenis")
      .then(({ default: Lenis }) => {
        if (ended) return;
        scroller.current = new Lenis({
          autoRaf: true,
          anchors: true,
          prevent: () => !!document.querySelector("dialog[open],.pswp"),
        });
      })
      .catch(() => {});
    return () => {
      ended = true;
      scroller.current?.destroy();
      scroller.current = null;
    };
  }, []);
  return <ScrollContext value={scroller}>{children}</ScrollContext>;
}

export function SectionLink({
  section,
  onClick,
  ...props
}: Omit<React.ComponentProps<typeof Link>, "href"> & { section: string }) {
  const path = usePathname();
  const scroller = useContext(ScrollContext);
  const hash = "#" + sections[section];
  return (
    <Link
      {...props}
      href={"/" + hash}
      onClick={(e) => {
        onClick?.(e);
        if (
          path !== "/" ||
          e.defaultPrevented ||
          e.ctrlKey ||
          e.metaKey ||
          e.shiftKey ||
          e.altKey
        )
          return;
        const target = document.getElementById(sections[section]);
        if (!target) return;
        e.preventDefault();
        e.stopPropagation();
        if (location.hash !== hash) history.pushState(null, "", hash);
        target.focus({ preventScroll: true });
        if (scroller.current)
          scroller.current.scrollTo(target, { duration: 0.78 });
        else
          target.scrollIntoView({
            behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
              ? "instant"
              : "smooth",
          });
      }}
    />
  );
}
