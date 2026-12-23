"use client";
import Link from "next/link";
import { ArrowRight, BookHeart, Stamp } from "lucide-react";
import type { Station } from "@/content/events";
import { useToday } from "../useToday";
import { addStamp, canVisit, usePassport, useTrips } from "./store";
import { StickerMark } from "./StickerMark";
import "./checkin.css";

// Under a ticket once its day has come.
export function CheckIn({ event }: { event: Station }) {
  const today = useToday();
  const { book } = usePassport();
  if (!canVisit(event, today)) return null;
  return book.stamps[String(event.id)] ? (
    <Link className="checkIn" data-stamped href="/passport">
      <StickerMark event={event} brief className="stampMark" />
      ไปมาแล้ว
      <span>
        เปิดสมุด <ArrowRight size={15} aria-hidden />
      </span>
    </Link>
  ) : (
    <button
      className="checkIn"
      aria-label={"ฉันไปงาน " + event.title + " มา"}
      onClick={() => addStamp(event)}
    >
      <Stamp size={18} aria-hidden /> ฉันไปมา
    </button>
  );
}
export function PassportInvite() {
  const { trips } = useTrips();
  const { book } = usePassport();
  const mine = trips.filter((e) => book.stamps[String(e.id)]);
  return (
    <Link className="passInvite" href="/passport">
      <BookHeart size={26} aria-hidden />
      <span>
        <strong lang="en">My Passport</strong>
        {mine.length
          ? "คุณไปหาแพรวมาแล้ว " + mine.length + " งาน ดู Recap ของคุณได้เลย"
          : "เคยไปงานไหนมาบ้าง เก็บตราประทับแล้วทำ Recap ไว้แชร์"}
      </span>
      <span className="inviteStamps" aria-hidden>
        {(mine.length ? mine : trips).slice(-3).map((e) => (
          <StickerMark key={e.id} event={e} brief className="stampMark" />
        ))}
      </span>
      <ArrowRight size={19} aria-hidden />
    </Link>
  );
}
