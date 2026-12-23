"use client";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { photoCategories, photos as fixed, type Photo } from "@/content/site";
import { PhotoCredit } from "./PhotoCredit";
import { useSiteContent } from "./SiteContent";
import "photoswipe/style.css";
import "./gallery.css";

const other = "อื่นๆ";
const day = new Intl.DateTimeFormat("th-TH-u-ca-gregory", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Bangkok",
});
// The id of a post on X holds the time it was posted. Photos from Facebook pages keep the day of
// the post. Other sources give the date we have.
function posted({ source, date }: Photo) {
  const id = source.match(
    /^https:\/\/(?:x|twitter)\.com\/\w+\/status\/(\d+)/,
  )?.[1];
  if (date && source.startsWith("https://www.facebook.com/"))
    return "โพสต์เมื่อ " + day.format(new Date(date));
  return id
    ? "โพสต์เมื่อ " +
        day.format(Number((BigInt(id) >> BigInt(22)) + BigInt(1288834974657)))
    : date;
}
export function Gallery({ compact = false }: { compact?: boolean }) {
  const { photos: added, hidden } = useSiteContent();
  const root = useRef<HTMLDivElement>(null);
  const [category, setCategory] = useState("");
  const all = useMemo(
    () => [...added, ...fixed].filter((p) => !hidden.includes(p.src)),
    [added, hidden],
  );
  const photos = useMemo(
    () =>
      compact
        ? all.slice(0, 8)
        : all.filter((p) => !category || (p.category || other) === category),
    [all, compact, category],
  );
  const counts = new Map<string, number>();
  for (const p of all) {
    const name = p.category || other;
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  const tabs = [
    ...new Set([
      ...photoCategories,
      ...[...counts.keys()].filter((c) => c !== other),
      other,
    ]),
  ].filter((c) => counts.has(c));
  function choose(name: string, tab: HTMLElement) {
    setCategory(name);
    // On a phone the tabs scroll sideways. Bring the chosen one to the middle.
    const box = tab.parentElement!;
    box.scrollTo({
      left: tab.offsetLeft - (box.clientWidth - tab.offsetWidth) / 2,
    });
    // The tabs follow down the page. A new kind starts from its first photo.
    const wall = root.current;
    if (wall && wall.getBoundingClientRect().top < 0) wall.scrollIntoView();
  }
  useEffect(() => {
    let dispose = () => {},
      gone = false;
    import("photoswipe/lightbox").then(({ default: Lightbox }) => {
      if (gone || !root.current) return;
      const lightbox = new Lightbox({
        gallery: root.current,
        children: ".photoOpen",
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
              const photo = photos[pswp.currIndex];
              const link = document.createElement("a");
              link.href = photo.source;
              link.target = "_blank";
              link.rel = "noopener noreferrer";
              link.textContent = "© " + photo.credit;
              const date = posted(photo);
              el.replaceChildren(date ? date + " · " : "", link);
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
  }, [photos]);
  return (
    <>
      {!compact && tabs.length > 1 && (
        <div className="photoTabs" role="group" aria-label="หมวดภาพ">
          {["", ...tabs].map((name) => (
            <button
              key={name}
              aria-pressed={category === name}
              onClick={(e) => choose(name, e.currentTarget)}
            >
              {name || "ทั้งหมด"}
              <small>{name ? counts.get(name) : all.length}</small>
            </button>
          ))}
        </div>
      )}
      <div ref={root} className={compact ? "polaroids" : "photoWall"}>
        {photos.map((photo, i) => (
          <figure
            key={photo.src}
            className={photo.height > photo.width ? "upright" : undefined}
          >
            <a
              className="photoOpen"
              href={photo.src}
              data-pswp-width={photo.width}
              data-pswp-height={photo.height}
            >
              <Image
                src={photo.src}
                width={photo.width}
                height={photo.height}
                sizes={
                  compact
                    ? "(max-width: 700px) 45vw, 400px"
                    : // On a phone every 11th print is as wide as the wall. See gallery.css.
                      `(max-width: 700px) ${i % 11 ? 46 : 90}vw, 400px`
                }
                alt={photo.alt || photo.name}
              />
            </a>
            <figcaption>
              <strong>{photo.name}</strong>
              <PhotoCredit photo={photo} />
            </figcaption>
          </figure>
        ))}
      </div>
    </>
  );
}
