"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Heart } from "lucide-react";
import { siInstagram, siTiktok } from "simple-icons";
import { channels } from "@/content/archive";
import { BrandMark, external } from "./BrandMark";
import { usePraew } from "./usePraew";
import "./follow.css";

const feeds = [
  {
    name: "Instagram",
    handle: "praew.bnk48.official",
    icon: siInstagram,
    link: channels.instagram,
    embed: channels.instagram + "embed/",
    style: "ig",
  },
  {
    name: "TikTok",
    handle: ".praewbnk48",
    icon: siTiktok,
    link: channels.tiktok,
    embed: "https://www.tiktok.com/embed/@.praewbnk48",
    style: "tt",
  },
];
function FeedCard({ feed }: { feed: (typeof feeds)[number] }) {
  const { name, handle, icon, link, embed, style } = feed;
  const root = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  // loading="lazy" starts thousands of pixels early, and these embeds are heavy.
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
  return (
    <section className={"feed " + style} aria-label={name} ref={root}>
      <a className="feedHeader" href={link} {...external}>
        <span lang="en">
          <BrandMark path={icon.path} />
          {name}
          <ArrowUpRight size={16} aria-hidden />
        </span>
        <strong>@{handle}</strong>
        <BrandMark path={icon.path} />
      </a>
      <iframe
        title={name + " · Praew BNK48"}
        src={near ? embed : undefined}
        allow="encrypted-media; fullscreen; picture-in-picture"
        referrerPolicy="strict-origin-when-cross-origin"
      />
    </section>
  );
}

const compact = new Intl.NumberFormat("en-US", {
  notation: "compact",
  maximumFractionDigits: 2,
});
function CountUp({ value }: { value: number }) {
  const element = useRef<HTMLElement>(null);
  const shown = useRef(0);
  useEffect(() => {
    const el = element.current;
    if (!el) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.textContent = compact.format(value);
      return;
    }
    let frame = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        const from = shown.current;
        const start = performance.now();
        const tick = (now: number) => {
          const t = Math.min(1, Math.max(0, (now - start) / 1100));
          shown.current = from + (value - from) * (1 - (1 - t) ** 3);
          el.textContent = compact.format(Math.round(shown.current));
          if (t < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value]);
  return <strong ref={element}>{compact.format(value)}</strong>;
}

const dayFormat = new Intl.DateTimeFormat("th-TH-u-ca-gregory", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "Asia/Bangkok",
});
export function Social() {
  const { stats, updated, live } = usePraew();
  return (
    <div className="socialGrid">
      {feeds.map((feed) => (
        <FeedCard key={feed.name} feed={feed} />
      ))}
      <a className="iamPass" href={channels.app} {...external}>
        <div className="iamMember">
          <Image src="/images/praew/iam.webp" alt="" width={78} height={78} />
          <div>
            <strong lang="en">Praew BNK48</strong>
            <small>
              ดูบน iAM48 <ArrowUpRight size={15} aria-hidden />
            </small>
          </div>
        </div>
        <div className="iamStats" lang="en">
          {["Oshi", "Kami-Oshi", "Gift", "Likes"].map((name, i) => (
            <div key={name} title={stats[i].toLocaleString("en-US")}>
              <CountUp value={stats[i]} />
              <small>{name}</small>
            </div>
          ))}
        </div>
        <Heart className="iamHeart" aria-hidden="true" />
      </a>
      <p className="iamUpdated">
        {live ? "อัปเดตล่าสุด" : "ข้อมูล ณ"} {dayFormat.format(new Date(updated))}
      </p>
    </div>
  );
}
