"use client";

import Image from "next/image";

import { useEffect, useRef, useState } from "react";
import { Columns3, Film, LayoutGrid } from "lucide-react";
import { albums, type Album } from "@/content/site";
import "photoswipe/style.css";
export function Gallery({
  album = albums[0],

}: {
  album?: Album;

}) {
  const [view, set] = useState("masonry"),
    root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let dispose = () => {},
      gone = false;
    import("photoswipe/lightbox").then(({ default: Lightbox }) => {
      if (gone || !root.current) return;
      const lightbox = new Lightbox({
        gallery: root.current,
        children: "a",
        pswpModule: () => import("photoswipe"),
        padding: { bottom: 86, left: 8, right: 8, top: 52 },
      });
      lightbox.on("uiRegister", () => {
        const pswp = lightbox.pswp!;
        pswp.ui?.registerElement({
          name: "caption",
          order: 9,
          isButton: false,
          appendTo: "root",
          onInit(el) {
            pswp.on("change", () => {
              const p = album.photos[pswp.currIndex];
              el.textContent = [p.alt, p.credit, p.date || album.date]
                .filter(Boolean)
                .join(" · ");
            });
          },
        });
      });
      lightbox.init();
      dispose = () => lightbox.destroy();
    });
    return () => {
      gone = true;
      dispose();
    };
  }, [album]);
  return (
    <>
      <div className="row" style={{justifyContent:"center"}}><div className="filters">
          {[LayoutGrid, Columns3, Film].map((Icon, i) => {
            const mode = ["masonry", "grid", "film"][i];
            return (
              <button
                key={mode}
                aria-label={mode}
                aria-pressed={mode === view}
                onClick={() => set(mode)}
              >
                <Icon />
              </button>
            );
          })}
        </div>
      </div>
      <div ref={root} className={"photos " + view}>
        {album.photos.map((p) => (
          <a
            key={p.src}
            href={p.src}
            title={[p.name, p.date].filter(Boolean).join(" · ")}
            data-pswp-width={p.width}
            data-pswp-height={p.height}
          >
            <Image
              src={p.src}
              width={p.width}
              height={p.height}
              sizes="(max-width:680px) 92vw, 45vw"
              alt={p.alt}
            />
          </a>
        ))}
      </div>
    </>
  );
}
