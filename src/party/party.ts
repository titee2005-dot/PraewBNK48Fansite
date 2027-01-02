// One fan, or a few who came together, who look for others to share a bill with at one round.
export type Party = {
  id: string;
  // The event and the round, see partyRounds in lib/planner.ts.
  event: string;
  round: string;
  // Whose cups are taken: by the writer, and by those found since.
  own: string[];
  met: string[];
  // Whose cups nobody has yet.
  seek: string[];
  bills: number;
  name: string;
  by: Channel;
  contact: string;
  note: string;
  at: number;
  // When the round is over and the party is taken off the page.
  till: number;
};
export const mostBills = 9;
export const longestNote = 120;

// Where the writer can be found. Only a name is kept, never an address, so a link from here can
// lead nowhere else.
export const channels = {
  x: { name: "X", ok: /^\w{1,15}$/, url: "https://x.com/" },
  ig: {
    name: "IG",
    ok: /^[\w.]{1,30}$/,
    url: "https://www.instagram.com/",
  },
  line: { name: "LINE", ok: /^[\w.-]{3,20}$/, url: "https://line.me/ti/p/~" },
  tiktok: {
    name: "TikTok",
    ok: /^[\w.]{2,24}$/,
    url: "https://www.tiktok.com/@",
  },
};
export type Channel = keyof typeof channels;
export const isChannel = (by: string): by is Channel =>
  Object.hasOwn(channels, by);
// The name in what was typed: mint, @mint or the address of a profile. Empty when it cannot be one.
export function handleFrom(by: Channel, typed: string) {
  const text = typed.replace(/[\s\u200b-\u200f]/g, "");
  const path = text.match(
    /^(?:https?:\/\/)?(?:[\w-]+\.)+[a-z]+\/(?:ti\/p\/~)?([^/?#]+)/i,
  )?.[1];
  const name = (path ?? text).replace(/^[@~]+/, "");
  return channels[by].ok.test(name) ? name : "";
}
// LINE has no @ in front of a name.
export const contactOf = ({ by, contact }: Pick<Party, "by" | "contact">) =>
  (by === "line" ? "" : "@") + contact;
export const linkOf = ({ by, contact }: Pick<Party, "by" | "contact">) =>
  channels[by].url + contact;
