"use client";
import { useEffect, useRef, useState } from "react";
import { Download, Share2, X } from "lucide-react";
import { loadFonts, type Draw } from "./draw";

const shapes = [
  ["story", "สตอรี่ 9:16", 1920],
  ["post", "โพสต์ 4:5", 1350],
] as const;
export function save(blob: Blob, file: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = file;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
// The picture is ready before the button is pressed. Phones only open their share sheet
// straight from a tap.
export function ShareCard({ draw, file }: { draw: Draw; file: string }) {
  const [shape, setShape] = useState<(typeof shapes)[number]>(shapes[0]);
  const [card, setCard] = useState<{ blob: Blob; url: string } | null>(null);
  const [problem, setProblem] = useState(false);
  const [name, , height] = shape;
  useEffect(() => {
    let url = "",
      gone = false;
    (async () => {
      await loadFonts();
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      canvas.height = height;
      await draw(canvas.getContext("2d")!, 1080, height);
      const blob = await new Promise<Blob | null>((done) =>
        canvas.toBlob(done, "image/png"),
      );
      if (!blob) throw Error();
      if (gone) return;
      url = URL.createObjectURL(blob);
      setProblem(false);
      setCard({ blob, url });
    })().catch(() => !gone && setProblem(true));
    return () => {
      gone = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [draw, height]);
  const image =
    card && new File([card.blob], `${file}-${name}.png`, { type: "image/png" });
  const canShare = !!image && !!navigator.canShare?.({ files: [image] });
  return (
    <div className="shareCard">
      <div className="shapeTabs" role="group" aria-label="ขนาดภาพ">
        {shapes.map((s) => (
          <button
            key={s[0]}
            aria-pressed={s === shape}
            onClick={() => setShape(s)}
          >
            {s[1]}
          </button>
        ))}
      </div>
      <div className="sharePreview" data-shape={name} aria-busy={!card}>
        {card && (
          // A picture made in this browser. There is nothing for next/image to fetch.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={card.url} alt="ตัวอย่างการ์ดที่จะแชร์" />
        )}
      </div>
      {problem && <p role="alert">สร้างภาพไม่สำเร็จ ลองเปิดหน้านี้ใหม่อีกครั้ง</p>}
      <div className="shareButtons">
        {canShare && (
          <button
            className="inkButton"
            onClick={() =>
              navigator
                .share({ files: [image], text: "#PraewBNK48 #BesidePraew" })
                .catch(() => {})
            }
          >
            <Share2 size={18} aria-hidden /> แชร์
          </button>
        )}
        <button
          className={canShare ? "lineButton" : "inkButton"}
          disabled={!image}
          onClick={() => image && save(image, image.name)}
        >
          <Download size={18} aria-hidden /> บันทึกภาพ
        </button>
      </div>
    </div>
  );
}
export function Sheet({
  label,
  close,
  className = "",
  children,
}: {
  label: string;
  close: () => void;
  className?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={"passSheet " + className}
      aria-label={label}
      data-lenis-prevent
      onCancel={(e) => {
        // A file picker inside sends its own cancel up here.
        if (e.target === ref.current) close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div>
        <button className="sheetClose" onClick={close} aria-label="ปิด">
          <X size={20} />
        </button>
        {children}
      </div>
    </dialog>
  );
}
