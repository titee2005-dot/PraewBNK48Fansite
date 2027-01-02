"use client";
import { useSyncExternalStore } from "react";
import { isChannel, type Channel } from "@/party/party";
import { keep } from "../planner/store";

// The keys to the parties this browser put up, by id. Whoever has the key may change them.
const keys = keep<Record<string, string>>("praew-parties", {}, (saved) =>
  Object.fromEntries(
    Object.entries(saved ?? {}).filter(([, key]) => typeof key === "string"),
  ),
);
export const useKeys = () =>
  useSyncExternalStore(keys.subscribe, keys.get, keys.first);
export const keyTo = (id: string) => keys.get()[id];
export const keepKey = (id: string, key: string) =>
  keys.set({ ...keys.get(), [id]: key });
export function dropKey(id: string) {
  const next = { ...keys.get() };
  delete next[id];
  keys.set(next);
}

// Who the writer is, so the next party has it filled in already.
export type Me = { name: string; by: Channel; contact: string };
const nobody: Me = { name: "", by: "x", contact: "" };
const me = keep<Me>("praew-party-me", nobody, (saved) => {
  const { name = "", by = "", contact = "" } = Object(saved);
  return {
    name: String(name),
    by: isChannel(String(by)) ? by : "x",
    contact: String(contact),
  };
});
export const useMe = () => useSyncExternalStore(me.subscribe, me.get, me.first);
export const keepMe = me.set;
