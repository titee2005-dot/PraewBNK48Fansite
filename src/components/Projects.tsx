"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Cake } from "lucide-react";
import { projects } from "@/content/archive";
import { useToday } from "./useToday";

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
          {v === "All" ? "ทั้งหมด" : v}
        </button>
      ))}
    </div>
  );
}
export function Projects() {
  const [status, setStatus] = useState("All");
  return (
    <>
      {projects.length ? (
        <>
          <Filters
            value={status}
            values={projects.map((p) => p.status)}
            onChange={setStatus}
          />
          {projects
            .filter((p) => status === "All" || status === p.status)
            .map((p) => (
              <article key={p.url}>
                <a href={p.url}>
                  {p.title} · {p.status}
                </a>
                <p>{p.description}</p>
                {p.album && <Link href={"/gallery/" + p.album}>ดูแกลเลอรี</Link>}
              </article>
            ))}
        </>
      ) : (
        <p>ยังไม่มีโปรเจกต์ที่ยืนยันจากผู้จัด ระหว่างนี้เขียนโปสการ์ดเก็บไว้เป็นที่ระลึกได้</p>
      )}
      <Link className="more" href="/guestbook">
        เขียนโปสการ์ดถึงแพรว <ArrowUpRight />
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
        ดูแกลเลอรี <ArrowUpRight />
      </Link>
    </>
  );
}
