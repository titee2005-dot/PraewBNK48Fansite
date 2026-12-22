"use client";
import { useEffect, useRef, useState } from "react";

import { usePraew } from "./usePraew";
import { Express } from "./Express";
import Image from "next/image";
import Link from "next/link";
import { Heart, Popcorn, ArrowUpRight, Cake } from "lucide-react";
import { siTiktok, siInstagram, siX, siLine } from "simple-icons";
import { Introduction } from "./Media";
import {
  channels,
  fanbase,
  clips,
  member,
  projects,
  type Clip,
} from "@/content/archive";
export function Profile() {
  return (
    <div className="memberPass">
      <figure>
        <Image
          unoptimized
          src={member.image.src}
          width={member.image.width}
          height={member.image.height}
          sizes="(max-width:700px) 90vw, 36vw"
          alt={member.image.alt}
        />
        <figcaption>Praew ♡</figcaption>
      </figure>
      <div>
        <p className="memberTeam">
          {member.team} · {member.generation}
        </p>
        <h3>{member.name}</h3>
        <p lang="en">{member.english}</p>
        <dl>
          {[
            ["วันเกิด", "23 พฤษภาคม 2551"],
            ["ของโปรด", member.likes],
            ["งานอดิเรก", member.hobbies],
          ].map(([label, value], i) => (
            <div key={label}>
              <dt>
                {i === 0 ? <Cake /> : i === 1 ? <Heart /> : <Popcorn />}
                {label}
              </dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <a className="more" href={member.url}>
          Official Profile <ArrowUpRight />
        </a>
        <Introduction />
      </div>
    </div>
  );
}
const previews = [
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
function Mark({ path }: { path: string }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden
    >
      <path d={path} />
    </svg>
  );
}
const external = { target: "_blank", rel: "noopener noreferrer" };
export function Social() {
  const { stats } = usePraew();
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  function choose(index: number) {
    const el = track.current;
    if (el) el.scrollTo({ left: el.clientWidth * index });
  }
  return (
    <div className="socialGrid">
      <div className="feedSwitch" role="group" aria-label="เลือกช่องทางติดตาม">
        {previews.map(({ name, icon }, i) => (
          <button
            key={name}
            aria-pressed={active === i}
            onClick={() => choose(i)}
          >
            <Mark path={icon.path} />
            {name}
          </button>
        ))}
      </div>
      <div
        className="feedTrack"
        ref={track}
        onScroll={(e) => {
          const el = e.currentTarget;
          setActive(el.scrollLeft > el.clientWidth / 2 ? 1 : 0);
        }}
      >
        {previews.map(({ name, handle, icon, link, embed, style }, i) => (
          <section
            className={"feed " + style}
            key={name}
            data-active={active === i}
            aria-label={name}
          >
            <a className="feedHeader" href={link} {...external}>
              <span>
                <Mark path={icon.path} />
                {name}
              </span>
              <strong>
                @{handle}
                <ArrowUpRight size={20} aria-hidden />
              </strong>
              <Mark path={icon.path} />
            </a>
            <iframe
              loading="lazy"
              title={name + " · Praew BNK48"}
              src={embed}
              allow="encrypted-media; fullscreen; picture-in-picture"
              referrerPolicy="strict-origin-when-cross-origin"
            />
          </section>
        ))}
      </div>
      <a className="iamPass" href={channels.app} {...external}>
        <div className="iamMember">
          <Image
            unoptimized
            loading="eager"
            src="/images/praew/iam.webp"
            alt=""
            width={78}
            height={78}
          />
          <div>
            <strong>Praew BNK48</strong>
            <small>
              iAM48 <ArrowUpRight size={15} />
            </small>
          </div>
        </div>
        <div className="iamStats">
          {["Oshi", "Kami-Oshi", "Gift", "Likes"].map((name, i) => (
            <div key={name} title={stats[i].toLocaleString("en-US")}>
              <strong>
                {new Intl.NumberFormat("en-US", {
                  notation: "compact",
                  maximumFractionDigits: 2,
                }).format(stats[i])}
              </strong>
              <small>{name}</small>
            </div>
          ))}
        </div>
        <Heart className="iamHeart" aria-hidden="true" />
      </a>
    </div>
  );
}
export function Community() {
  return (
    <div className="fanStation">
      <div className="fanName">
        <span className="fanMark">
          <Image
            unoptimized
            src="/images/beside-mark.png"
            width={84}
            height={84}
            alt=""
          />
        </span>
        <span>
          <strong>Beside Praew</strong>
          <small>Praew BNK48 Fanbase</small>
        </span>
      </div>
      <div className="fanRoutes">
        <a className="fanX" href={fanbase.x} {...external}>
          <Mark path={siX.path} />
          @BesidePraewTH
          <ArrowUpRight />
        </a>
        <a className="fanIG" href={fanbase.instagram} {...external}>
          <Mark path={siInstagram.path} />
          @besidepraew_th
          <ArrowUpRight />
        </a>
        <a className="fanLine" href={fanbase.chat} {...external}>
          <Mark path={siLine.path} />
          LINE OpenChat
          <ArrowUpRight />
        </a>
      </div>
    </div>
  );
}
export function useToday() {
  const [today, set] = useState("");
  useEffect(() => {
    const update = () =>
      set(new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10));
    const t = setTimeout(update, 0),
      i = setInterval(update, 60000);
    return () => {
      clearInterval(i);
      clearTimeout(t);
    };
  }, []);
  return today;
}
function Filters({
  values,
  value,
  onChange,
}: {
  values: string[];
  value: string;
  onChange: (s: string) => void;
}) {
  return (
    <div className="filters">
      {["All", ...new Set(values)].map((v) => (
        <button key={v} aria-pressed={value === v} onClick={() => onChange(v)}>
          {v}
        </button>
      ))}
    </div>
  );
}
const year = (c: Clip) => c.date.slice(0, 4);
export function Journey() {
  const [filter, set] = useState("All"),
    [active, select] = useState(0);
  const today = useToday();
  const list = clips.filter((c) => filter === "All" || year(c) === filter);
  return (
    <>
      <div className="row expressTools">
        <Filters
          values={clips.map(year)}
          value={filter}
          onChange={(v) => {
            select(0);
            set(v);
          }}
        />
        {today && (
          <p>
            {Math.floor(
              (Date.parse(today) - Date.parse("2025-10-11")) / 86400000,
            ).toLocaleString()}{" "}
            วันนับจากเดบิวต์
          </p>
        )}
      </div>
      {clips
        .filter((c) => c.date < today && today.slice(5) === c.date.slice(5))
        .map((c) => (
          <p key={c.id}>
            On this day · {c.date} · {c.title}
          </p>
        ))}
      <Express list={list} active={active} select={select} />
    </>
  );
}
export function Projects() {
  const [status, set] = useState("All");
  return (
    <>
      {projects.length ? (
        <>
          <Filters
            value={status}
            values={projects.map((p) => p.status)}
            onChange={set}
          />
          {projects
            .filter((p) => status === "All" || status === p.status)
            .map((p) => (
              <article key={p.url}>
                <a href={p.url}>
                  {p.title} · {p.status}
                </a>
                <p>{p.description}</p>
                {p.album && <Link href={"/gallery/" + p.album}>Gallery</Link>}
              </article>
            ))}
        </>
      ) : (
        <p>ยังไม่มีโปรเจกต์ที่ยืนยันจากผู้จัด ระหว่างนี้เขียนโปสการ์ดเก็บไว้เป็นที่ระลึกได้</p>
      )}
      <Link className="more" href="/guestbook">
        Postcards to Praew <ArrowUpRight />
      </Link>
    </>
  );
}
export function Birthday() {
  const day = useToday(),
    next =
      Number(day.slice(0, 4)) + (day.slice(5) > "05-23" ? 1 : 0) + "-05-23";
  return (
    <>
      <div className="birthday">
        <Cake />
        <h2>23 May</h2>
        {day && (
          <p>
            {next === day
              ? "สุขสันต์วันเกิดแพรว"
              : "อีก " +
                (Date.parse(next) - Date.parse(day)) / 86400000 +
                " วัน จะถึงวันเกิดแพรว"}
          </p>
        )}
        <Link className="btn pale" href="/guestbook">
          เขียนการ์ดอวยพร
        </Link>
      </div>
      <Projects />
      <Link className="more" href="/gallery">
        Gallery <ArrowUpRight />
      </Link>
    </>
  );
}
