import { useEffect, useRef, useState } from "react";

// True once the element is close to the screen. loading="lazy" starts thousands of pixels early,
// and embeds are heavy.
export function useNear<T extends HTMLElement>() {
  const root = useRef<T>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        setNear(true);
      },
      { rootMargin: "500px" },
    );
    observer.observe(root.current!);
    return () => observer.disconnect();
  }, []);
  return [root, near] as const;
}
