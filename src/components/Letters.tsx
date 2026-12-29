"use client";
import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Mails,
  PenLine,
  Ticket,
  Trophy,
} from "lucide-react";
import {
  letterKinds,
  letterLink,
  letterPhoto,
  letterThumb,
  type Letter,
} from "@/content/letters";
import { external } from "./BrandMark";
import { useNear } from "./useNear";
import "photoswipe/style.css";
import "./letters.css";

// How much of a long post shows before it is opened.
const closed = 380;

type Kind = keyof typeof letterKinds;
const kinds = [
  [null, Mails],
  ["event", Ticket],
  ["thanks", Trophy],
  ["story", PenLine],
] as const;

// Words a browser would otherwise cut in two at the end of a line.
const unbroken =
  /((?:นะคะ|นะค้า|ตื่นเต้น|ทุกคน|ที่สุด|ขอบคุณ|รู้สึก|ความสุข|ความหมาย|ภูมิใจ|แรก)[ๆะ]*)/;

function Post({ letter }: { letter: Letter }) {
  const [root, near] = useNear<HTMLElement>();
  const body = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);
  const [whole, setWhole] = useState(false);
  const { title, posted, text, photos = [] } = letter;
  useEffect(() => {
    const observer = new ResizeObserver(([{ contentRect }]) =>
      setHeight(contentRect.height),
    );
    observer.observe(body.current!);
    return () => observer.disconnect();
  }, []);
  // A tap on a photo opens it large, as in the gallery.
  useEffect(() => {
    if (!near) return;
    let gone = false,
      close = () => {};
    import("photoswipe/lightbox").then(({ default: Lightbox }) => {
      if (gone) return;
      const lightbox = new Lightbox({
        gallery: body.current!,
        children: ".letterPhotos a",
        pswpModule: () => import("photoswipe"),
      });
      lightbox.init();
      close = () => lightbox.destroy();
    });
    return () => {
      gone = true;
      close();
    };
  }, [near]);
  // Only a phone folds a long post. On a computer the post scrolls in its frame.
  const long = height > closed + 60;
  function toggle() {
    setWhole(!whole);
    if (whole && root.current!.getBoundingClientRect().top < 0)
      root.current!.scrollIntoView({ block: "start" });
  }
  return (
    <article
      className="letterPost"
      ref={root}
      tabIndex={0}
      aria-label={title}
      data-lenis-prevent-wheel
    >
      <div
        className="letterBody"
        data-folded={(long && !whole) || undefined}
        data-whole={whole || undefined}
        style={{ "--closed": closed + "px" } as CSSProperties}
      >
        <div ref={body}>
          <h3>{title}</h3>
          <p className="letterFrom">
            {posted}
            <a href={letterLink(letter)} {...external}>
              ดูต้นทาง <ArrowUpRight size={15} aria-hidden />
            </a>
          </p>
          {photos.length > 0 && (
            <div className="letterPhotos">
              {photos.map(([file, width, height], i) => {
                const src = letterPhoto(file);
                return (
                  <a
                    key={file}
                    href={src}
                    data-pswp-width={width}
                    data-pswp-height={height}
                    style={{ "--shape": width / height } as CSSProperties}
                  >
                    <Image
                      src={src}
                      width={width}
                      height={height}
                      sizes="(max-width: 800px) 60vw, 340px"
                      alt={`ภาพจากโพสต์ของแพรว ${i + 1} จาก ${photos.length}`}
                    />
                  </a>
                );
              })}
            </div>
          )}
          <div className="letterText">
            {text.split(/\n\s*\n/).map((part, i) => (
              <div key={i}>
                {part.split("\n").map((line, j) => (
                  <p key={j}>
                    {line
                      .split(unbroken)
                      .map((words, k) =>
                        k % 2 ? <span key={k}>{words}</span> : words,
                      )}
                  </p>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
      {long && (
        <button aria-expanded={whole} onClick={toggle}>
          {whole ? "ย่อโพสต์" : "อ่านทั้งโพสต์"}
          {whole ? (
            <ChevronUp size={17} aria-hidden />
          ) : (
            <ChevronDown size={17} aria-hidden />
          )}
        </button>
      )}
    </article>
  );
}

// `letters` comes newest first.
export function Letters({ letters }: { letters: Letter[] }) {
  const ofKind = (kind: Kind | null) =>
    letters.filter((letter) => !kind || letter.kind === kind);
  const [kind, setKind] = useState<Kind | null>(null);
  const [chosenId, setChosen] = useState(letters[0].id);
  const chosen = letters.find(({ id }) => id === chosenId) ?? letters[0];
  const list = useRef<HTMLDivElement>(null);
  const shown = ofKind(kind);

  // Keep the chosen one in view in the list, which scrolls down on a computer and sideways on a phone.
  useEffect(() => {
    const box = list.current;
    const button = box?.querySelector<HTMLElement>("[aria-pressed='true']");
    if (!box || !button) return;
    box.scrollTo({
      left: button.offsetLeft - (box.clientWidth - button.offsetWidth) / 2,
      top: button.offsetTop - (box.clientHeight - button.offsetHeight) / 2,
      behavior: "smooth",
    });
  }, [chosenId, kind]);
  return (
    <div className="letters">
      <div className="letterKinds" role="group" aria-label="เลือกหัวข้อ">
        {kinds.map(([it, Icon]) => (
          <button
            key={it}
            aria-pressed={it === kind}
            onClick={() => {
              setKind(it);
              if (!ofKind(it).includes(chosen)) setChosen(ofKind(it)[0].id);
            }}
          >
            <Icon size={18} aria-hidden />
            <span>{it ? letterKinds[it] : "ทั้งหมด"}</span>{" "}
            <small>{ofKind(it).length}</small>
          </button>
        ))}
      </div>
      <div className="letterDesk">
        <div
          className="letterList"
          role="group"
          aria-label="เลือกโพสต์"
          ref={list}
          // The smooth scrolling of the page would take the wheel from the list.
          data-lenis-prevent-wheel
        >
          {shown.map((letter) => (
            <button
              key={letter.id}
              className={letter.kind === "thanks" ? "champ" : undefined}
              aria-pressed={letter === chosen}
              onClick={() => setChosen(letter.id)}
            >
              <Image
                src={letterThumb(letter)}
                alt=""
                width={72}
                height={72}
                unoptimized={!letter.found}
              />
              <span>
                <strong>{letter.title}</strong>
                <small>
                  {letter.kind === "thanks" && <Trophy size={13} aria-hidden />}
                  {letter.posted}
                </small>
              </span>
            </button>
          ))}
        </div>
        {/* Each post starts at its top, and folded on a phone. */}
        <Post key={chosen.id} letter={chosen} />
      </div>
    </div>
  );
}
