"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { Party } from "@/party/party";
import { dropKey, keepKey, keyTo } from "./own";

const pause = 60000;
type Board = { posts: Party[]; closed: boolean };
// What this visitor just did. The list may be older than that for a moment.
type Change = { id: string; party?: Party; at: number };
export type Send = (
  party: Partial<Party>,
  remove?: boolean,
) => Promise<{ problem?: string; id: string }>;

// Everybody who looks for others, asked for again every minute and when somebody comes back.
export function useParties() {
  const [board, setBoard] = useState<Board>();
  const [changes, setChanges] = useState<Change[]>([]);
  const [failed, setFailed] = useState(false);
  const ask = useCallback(async () => {
    const at = Date.now();
    try {
      const answer = await fetch("/hachicha/posts", { cache: "no-cache" });
      if (!answer.ok) throw Error(String(answer.status));
      setBoard(await answer.json());
      setChanges((now) => now.filter((c) => at - c.at < pause / 2));
      setFailed(false);
    } catch {
      // No signal in the hall. What is on the page stays until the next time.
      setFailed(true);
    }
  }, []);
  useEffect(() => {
    const again = () => {
      if (!document.hidden) void ask();
    };
    again();
    const timer = setInterval(again, pause);
    document.addEventListener("visibilitychange", again);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", again);
    };
  }, [ask]);

  const parties = useMemo(() => {
    const changed = new Map(changes.map((c) => [c.id, c.party]));
    return [
      ...(board?.posts ?? []).filter((p) => !changed.has(p.id)),
      ...[...changed.values()].filter((p) => p !== undefined),
    ].sort((a, b) => a.at - b.at);
  }, [board, changes]);

  // Says what went wrong, if anything did.
  const send = useCallback<Send>(async (party, remove) => {
    const id = party.id ?? crypto.randomUUID();
    const key = keyTo(id) ?? crypto.randomUUID();
    try {
      const answer = await fetch("/hachicha/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...party, id, key, old: !!party.id, remove }),
      });
      const { problem, party: kept } = await answer.json();
      if (problem) return { problem, id };
      if (remove) dropKey(id);
      else keepKey(id, key);
      setChanges((now) => [
        ...now.filter((c) => c.id !== id),
        { id, party: kept, at: Date.now() },
      ]);
      return { id };
    } catch {
      return { problem: "ส่งไม่สำเร็จ เน็ตอาจสะดุด ลองอีกครั้ง", id };
    }
  }, []);
  return {
    parties,
    ready: !!board,
    closed: !!board?.closed,
    // Nothing could be read so far.
    failed: failed && !board,
    send,
  };
}
