"use client";
import { useEffect, useRef, useState } from "react";
import { coverVideo } from "@/content/site";

const { small, medium, large } = coverVideo;
// 4K only where the screen is big enough and the device plays it without effort.
async function pick() {
  if (innerWidth <= 700) return small;
  if (innerWidth < 1200) return medium;
  try {
    const { smooth, powerEfficient } =
      await navigator.mediaCapabilities.decodingInfo({
        type: "file",
        video: {
          contentType: 'video/mp4; codecs="avc1.640033"',
          width: 3840,
          height: 2160,
          bitrate: 16e6,
          framerate: 25,
        },
      });
    if (smooth && powerEfficient) return large;
  } catch {}
  return medium;
}

// The moving cover, already cut to length, so it loops without a seam. The photo beneath stays
// while it loads, and for good if it cannot be played.
export function CoverClip() {
  const video = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState<string>();
  const [shown, setShown] = useState(false);
  useEffect(() => {
    let gone = false;
    pick().then((file) => {
      if (!gone) setSrc(file);
    });
    return () => {
      gone = true;
    };
  }, []);
  useEffect(() => {
    const el = video.current!;
    if (!src) return;
    let visible = true;
    const apply = () => {
      if (!visible || document.hidden) el.pause();
      // Refused in some battery saving modes. The photo stays then.
      else el.play().catch(() => {});
    };
    const watch = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      apply();
    });
    watch.observe(el);
    document.addEventListener("visibilitychange", apply);
    return () => {
      watch.disconnect();
      document.removeEventListener("visibilitychange", apply);
    };
  }, [src]);
  return (
    <div className="coverVideo" data-shown={shown} aria-hidden>
      <video
        ref={video}
        src={src}
        muted
        loop
        playsInline
        preload="auto"
        onPlaying={() => setShown(true)}
        onError={() => {
          setShown(false);
          if (src === large) setSrc(medium);
        }}
      />
    </div>
  );
}
