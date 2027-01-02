"use client";
import { useEffect, useState, type ReactNode } from "react";
import { Download, Share2 } from "lucide-react";
import { save } from "../passport/draw";
import { asFile } from "./picture";
import { Popup } from "./Popup";

type Made = { file: File; url: string; small: string };

function smaller(canvas: HTMLCanvasElement) {
  const small = document.createElement("canvas");
  small.width = 144;
  small.height = canvas.width * 5 === canvas.height * 4 ? 180 : 192;
  const ctx = small.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  // Filled from the top, whatever the shape of the picture.
  const by = Math.max(144 / canvas.width, small.height / canvas.height);
  const wide = canvas.width * by;
  ctx.drawImage(canvas, (144 - wide) / 2, 0, wide, canvas.height * by);
  return small.toDataURL("image/jpeg", 0.85);
}

// A picture, seen and chosen from several looks before it is kept or shared.
export function ShareDialog<Look extends string>({
  title,
  looks,
  draw,
  file,
  className = "",
  more,
  close,
}: {
  title: string;
  looks: [Look, string][];
  // The same function as long as the picture is the same.
  draw: (look: Look) => Promise<HTMLCanvasElement>;
  // The name that it is kept under, before that of the look.
  file: string;
  className?: string;
  more?: ReactNode;
  close: () => void;
}) {
  const [names] = useState(() => looks.map(([id]) => id));
  const [look, setLook] = useState(names[0]);
  // Every look is drawn as soon as the window opens, one after the other. Phones only open their
  // share sheet straight from a tap, so the file has to be there by then.
  const [made, setMade] = useState<Partial<Record<Look, Made | null>>>({});
  useEffect(() => {
    let gone = false;
    const urls: string[] = [];
    (async () => {
      for (const id of names) {
        let one: Made | null = null;
        try {
          const canvas = await draw(id);
          const blob = await asFile(canvas);
          if (gone) return;
          const url = URL.createObjectURL(blob);
          urls.push(url);
          one = {
            file: new File([blob], `${file}-${id}.jpg`, { type: blob.type }),
            url,
            small: smaller(canvas),
          };
        } catch {
          if (gone) return;
        }
        setMade((all) => ({ ...all, [id]: one }));
        // A tap gets its turn in between.
        await new Promise((next) => setTimeout(next, 20));
        if (gone) return;
      }
    })();
    return () => {
      gone = true;
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [names, draw, file]);
  const shown = made[look];
  const canShare = !!shown && !!navigator.canShare?.({ files: [shown.file] });
  return (
    <Popup name={title} className={"shareDialog " + className} close={close}>
      <div className="shareTop">
        <h2>{title}</h2>
        {more}
      </div>
      <div className="shareView" key={look} aria-busy={shown === undefined}>
        {shown && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={shown.url}
            alt={"ภาพแบบ" + looks.find(([id]) => id === look)?.[1]}
          />
        )}
        {shown === null && <p role="alert">สร้างภาพไม่สำเร็จ ลองเลือกแบบอื่น</p>}
      </div>
      <div className="shareLooks" role="group" aria-label="แบบของภาพ">
        {looks.map(([id, name]) => (
          <button
            key={id}
            aria-pressed={id === look}
            onClick={() => setLook(id)}
          >
            <i
              style={
                made[id]
                  ? { backgroundImage: `url(${made[id].small})` }
                  : undefined
              }
              aria-hidden
            />
            {name}
          </button>
        ))}
      </div>
      <div className="shareDo">
        <button
          className={canShare ? "planKeep" : "planPrimary"}
          disabled={!shown}
          onClick={() => shown && save(shown.file, shown.file.name)}
        >
          <Download size={18} aria-hidden /> บันทึกภาพ
        </button>
        {canShare && (
          <button
            className="planPrimary"
            onClick={() =>
              // Closing the share sheet is not a failure.
              navigator.share({ files: [shown.file] }).catch(() => {})
            }
          >
            <Share2 size={18} aria-hidden /> แชร์
          </button>
        )}
      </div>
    </Popup>
  );
}
