"use client";
import { useEffect, useState } from "react";
import { Download, Share2 } from "lucide-react";
import type { Station } from "@/content/events";
import type { Picks, Planner, Slot } from "@/lib/planner";
import { save } from "../passport/draw";
import { asFile, type PlanPicture } from "./picture";
import { Popup } from "./Popup";
import { drawPoster, looks, type LookName } from "./posters";
import { toPicture } from "./toPicture";

// A plan as a picture, seen and chosen from several looks before it is kept or shared.
export function SharePlan(source: {
  title: [string, string];
  planner: Planner;
  event: Station;
  slots: Slot[];
  picks: Picks;
  total: string;
}) {
  const [plan, setPlan] = useState<PlanPicture>();
  return (
    <>
      <button
        className="planKeep"
        aria-haspopup="dialog"
        onClick={(e) =>
          setPlan(toPicture(source, e.currentTarget.closest(".planPage")!))
        }
      >
        <Share2 size={18} aria-hidden /> แชร์
      </button>
      {plan && (
        <ShareDialog
          plan={plan}
          name={"my-plan-" + source.event.date}
          close={() => setPlan(undefined)}
        />
      )}
    </>
  );
}

const names = Object.keys(looks) as LookName[];
type Made = { file: File; url: string; small: string };

function smaller(canvas: HTMLCanvasElement) {
  const small = document.createElement("canvas");
  small.width = 144;
  small.height = 192;
  const ctx = small.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(canvas, 0, 0, 144, (144 * canvas.height) / canvas.width);
  return small.toDataURL("image/jpeg", 0.85);
}

function ShareDialog({
  plan,
  name,
  close,
}: {
  plan: PlanPicture;
  name: string;
  close: () => void;
}) {
  const [look, setLook] = useState(names[0]);
  // Every look is drawn as soon as the window opens, one after the other. Phones only open their
  // share sheet straight from a tap, so the file has to be there by then.
  const [made, setMade] = useState<Partial<Record<LookName, Made | null>>>({});
  useEffect(() => {
    let gone = false;
    const urls: string[] = [];
    (async () => {
      for (const id of names) {
        let one: Made | null = null;
        try {
          const canvas = await drawPoster(id, plan);
          const blob = await asFile(canvas);
          if (gone) return;
          const url = URL.createObjectURL(blob);
          urls.push(url);
          const file = new File([blob], `${name}-${id}.jpg`, {
            type: blob.type,
          });
          one = { file, url, small: smaller(canvas) };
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
  }, [plan, name]);
  const shown = made[look];
  const canShare = !!shown && !!navigator.canShare?.({ files: [shown.file] });
  return (
    <Popup name="แชร์แผนของฉัน" className="shareDialog" close={close}>
      <h2>แชร์แผนของฉัน</h2>
      <div className="shareView" key={look} aria-busy={shown === undefined}>
        {shown && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={shown.url} alt={"ภาพแผนแบบ" + looks[look][0]} />
        )}
        {shown === null && <p role="alert">สร้างภาพไม่สำเร็จ ลองเลือกแบบอื่น</p>}
      </div>
      <div className="shareLooks" role="group" aria-label="แบบของภาพ">
        {names.map((id) => (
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
            {looks[id][0]}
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
