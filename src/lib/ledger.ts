import { createHash, timingSafeEqual } from "node:crypto";
import { storage, storageReady } from "./storage";

// Server only. A file in the site's own store that visitors write to, such as the wishes for a
// birthday. The free plan allows 2,000 saves a month for everything on the site, and closes the
// store for 30 days after that, so each of these files stops well before, until the next month.
export type Ledger = {
  // The team can stop taking new entries.
  closed?: boolean;
  month?: string;
  // How often it was saved this month.
  writes: number;
};

// Only the browser that sent an entry has its key, so only that one can change it. Kept as a hash.
export const lockOf = (key: string) =>
  createHash("sha256").update(key).digest("hex");
export const opens = (lock: string, key: string) =>
  timingSafeEqual(Buffer.from(lock), Buffer.from(lockOf(key)));

const monthNow = () =>
  new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 7);
const writesOf = (now: Ledger) => (now.month === monthNow() ? now.writes : 0);
const pause = (ms: number) => new Promise((done) => setTimeout(done, ms));

export function ledger<T extends Ledger>(
  file: string,
  empty: T,
  mostWrites: number,
) {
  async function load() {
    const saved = storageReady ? await storage.read(file, true) : null;
    const now: T = saved ? JSON.parse(saved.data.toString("utf8")) : empty;
    return { now, version: saved?.version };
  }
  // Changes that arrive close together are saved together, and one save follows the other. A save
  // from another server is noticed and built upon. A change that is refused leaves the rest alone.
  type Change = {
    edit: (now: T) => T;
    done: () => void;
    failed: (error: unknown) => void;
  };
  let waiting: Change[] = [];
  let busy = false;
  async function work() {
    busy = true;
    while (waiting.length) {
      await pause(300);
      const group = waiting;
      waiting = [];
      try {
        await save(group);
      } catch (error) {
        for (const one of group) one.failed(error);
      }
    }
    busy = false;
  }
  async function save(group: Change[]) {
    if (!storageReady) throw Error("No Blob store is connected");
    for (let attempt = 0; attempt < 6; attempt++) {
      const { now, version } = await load();
      const good: Change[] = [];
      const refused: [Change, unknown][] = [];
      let after = now;
      for (const one of group)
        try {
          after = one.edit(after);
          good.push(one);
        } catch (error) {
          refused.push([one, error]);
        }
      const month = { month: monthNow(), writes: writesOf(now) + 1 };
      const saved =
        after === now ||
        (await storage.replace(
          file,
          JSON.stringify({ ...after, ...month }),
          version,
        ));
      if (saved) {
        for (const one of good) one.done();
        for (const [one, error] of refused) one.failed(error);
        return;
      }
      await pause(60 + Math.random() * 200);
    }
    throw Error(file + " kept changing while saving");
  }
  return {
    read: async () => (await load()).now,
    isClosed: (now: T) => !!now.closed || writesOf(now) >= mostWrites,
    // `edit` returns what it was given when there is nothing to change.
    change: (edit: Change["edit"]) =>
      new Promise<void>((done, failed) => {
        waiting.push({ edit, done, failed });
        if (!busy) void work();
      }),
    setClosed(closed: boolean) {
      return this.change((now) =>
        !!now.closed === closed ? now : { ...now, closed },
      );
    },
  };
}
