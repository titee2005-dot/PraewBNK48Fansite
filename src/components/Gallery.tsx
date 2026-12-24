"use client";
import Image, { getImageProps } from "next/image";
import {
  memo,
  startTransition,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { photoCategories, photos as fixed, type Photo } from "@/content/site";
import { hang } from "@/lib/photoWall";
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
// On a phone every 11th print is as wide as the wall. See gallery.css.
const isWide = (i: number) => i % 11 === 0;
const wallSizes = (wide: boolean) =>
  `(max-width: 700px) ${wide ? 90 : 46}vw, (max-height: 500px) 24vw, 400px`;

// Downloads every photo of the wall into the browser's cache, three at a time, behind whatever the
// page needs first. The files are small. Drawing them is what takes memory, and that waits until a
// print comes near the screen.
function fetchAll(photos: Photo[]) {
  const { connection } = navigator as { connection?: { saveData?: boolean } };
  if (connection?.saveData) return () => {};
  let next = 0,
    gone = false;
  const work = () => {
    const i = next++,
      photo = photos[i];
    if (gone || !photo) return;
    const { props } = getImageProps({
      src: photo.src,
      width: photo.width,
      height: photo.height,
      sizes: wallSizes(isWide(i)),
      alt: "",
    });
    const img = document.createElement("img");
    img.onload = img.onerror = work;
    img.fetchPriority = "low";
    img.sizes = props.sizes!;
    img.srcset = props.srcSet!;
  };
  const wait = setTimeout(() => {
    for (let n = 0; n < 3; n++) work();
  }, 2500);
  return () => {
    gone = true;
    clearTimeout(wait);
  };
}
// The page opens with the prints of the first screens and hangs the rest right after. All at once
// they kept a phone waiting for seconds after the tap. Both are whole rounds of the phone's wall.
const opening = 33,
  more = 44;
const Print = memo(function Print({
  photo,
  compact,
  wide,
  first,
  near,
  spot,
}: {
  photo: Photo;
  compact: boolean;
  wide: boolean;
  first: boolean;
  near: boolean;
  spot?: CSSProperties;
}) {
  const print = useRef<HTMLElement>(null);
  const [far, setFar] = useState(!compact && !near);
  const alt = photo.alt || photo.name;
  // Hundreds of sharp photos at once slow any device down, and an iPhone closes the page. A print
  // lets go of its photo a few screens away, and has it back from the cache before it is seen.
  useEffect(() => {
    if (compact) return;
    const watch = new IntersectionObserver(
      (seen) => setFar(!seen.at(-1)!.isIntersecting),
      { rootMargin: "1800px 0px" },
    );
    watch.observe(print.current!);
    return () => watch.disconnect();
  }, [compact]);
  return (
    <figure ref={print} style={spot}>
      <a
        className="photoOpen"
        href={photo.src}
        aria-label={far ? alt : undefined}
        data-pswp-width={photo.width}
        data-pswp-height={photo.height}
      >
        {!far && (
          <Image
            src={photo.src}
            width={photo.width}
            height={photo.height}
            sizes={compact ? "(max-width: 700px) 45vw, 400px" : wallSizes(wide)}
            loading={first ? "eager" : "lazy"}
            alt={alt}
          />
        )}
      </a>
      <figcaption>
        <strong>{photo.name}</strong>
        <PhotoCredit photo={photo} />
      </figcaption>
    </figure>
  );
});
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
  // Where each print hangs when the wall has 2 to 6 columns. See gallery.css.
  const { spots, room } = useMemo(() => {
    if (compact) return { spots: [], room: undefined };
    const walls = [2, 3, 4, 5, 6].map((n) => hang(photos, n));
    // The height of the finished wall, so the page does not grow under the reader.
    const room = Object.fromEntries([
      ["--count", photos.length],
      ...walls.map((wall, w) => [
        "--end" + (w + 2),
        Math.max(0, ...wall.map(({ row, rows }) => row + rows)),
      ]),
    ]) as CSSProperties;
    const spots = photos.map((_, i) =>
      Object.fromEntries(
        walls.map((wall, w) => {
          const { column, row, rows } = wall[i];
          return [
            "--at" + (w + 2),
            `${row + 1} / ${column + 1} / span ${rows}`,
          ];
        }),
      ),
    );
    return { spots, room };
  }, [photos, compact]);
  const [hung, setHung] = useState(opening);
  const filling = !compact && hung < photos.length;
  useEffect(() => {
    if (!filling) return;
    const wait = setTimeout(
      () => startTransition(() => setHung((n) => n + more)),
      50,
    );
    return () => clearTimeout(wait);
  }, [filling, hung]);
  useEffect(() => (compact ? undefined : fetchAll(all)), [all, compact]);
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
      // A print far down the wall holds no photo to read the text from.
      lightbox.addFilter("itemData", (item, i) => ({
        ...item,
        alt: photos[i].alt || photos[i].name,
      }));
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
      <div className={compact ? undefined : "photoHall"}>
        <div
          ref={root}
          className={compact ? "polaroids" : "photoWall"}
          data-filling={filling || undefined}
          style={filling ? room : undefined}
        >
          {photos.slice(0, hung).map((photo, i) => (
            <Print
              key={photo.src}
              photo={photo}
              compact={compact}
              wide={isWide(i)}
              first={!compact && i < 3}
              near={i < opening}
              spot={spots[i]}
            />
          ))}
        </div>
      </div>
    </>
  );
}
