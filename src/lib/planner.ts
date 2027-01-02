import type { Station } from "@/content/events";

// Who is where and when at one event, as entered on the admin page.
export type PlanRound = {
  day: string;
  start: string;
  end?: string;
  // The lane to queue in, where the sheet numbers them.
  lane?: number;
  members: string[];
};
// One way to join an activity, such as a print or a print with the file.
export type TicketOption = { name?: string; tickets: number };
// What is paid for apart from the tickets, such as a cup of tea.
export type Sale = {
  name: string;
  // What one of them is called.
  unit: string;
  // Baht for one.
  price?: number;
  // The event the price comes from, as long as this one has not announced its own.
  like?: string;
};
export type PlanGroup = {
  id: string;
  activity: string;
  // One word for it, where there is room for no more.
  short?: string;
  // Empty when an activity needs no tickets.
  options: TicketOption[];
  sells?: Sale;
  // What to know before joining, such as where to get a coupon.
  note?: string;
  // Whether its queue closes early, see Planner. Left out, it does when it needs tickets.
  queue?: boolean;
  // Its colour, see look.ts. Left out, it goes by the place in the list.
  tone?: number;
  rounds: PlanRound[];
};
export type Planner = {
  // The id of the event.
  event: string;
  // What fans call the event for short, where there are more to choose from.
  name?: string;
  // The post that announced the rounds.
  source?: string;
  // The colour of the event, taken from its poster.
  color?: string;
  // Baht for one ticket.
  price?: number;
  // Queues close this many minutes before the end of a round.
  closes?: number;
  // Too few rounds for a picture to keep.
  noPicture?: boolean;
  // Set by onlyPraew where other members have rounds too.
  others?: boolean;
  // What Praew does on the stage. It is shown among her rounds and cannot be planned.
  shows?: { name: string; day: string; start: string; end?: string }[];
  groups: PlanGroup[];
};
export const praew = "Praew";

const dayMs = 86400000;
export function eventDays({ date, endDate, days }: Station) {
  if (days) {
    const month = date.slice(0, 8);
    return (days.match(/\d+/g) ?? []).map((d) => month + d.padStart(2, "0"));
  }
  const from = Date.parse(date),
    to = Math.max(from, Date.parse(endDate ?? date));
  const count = Math.min(31, Math.round((to - from) / dayMs) + 1);
  return Array.from({ length: count }, (_, i) =>
    new Date(from + i * dayMs).toISOString().slice(0, 10),
  );
}

// An announcement that is replaced comes back under another id. The planner made for the old one
// follows it to the event on the same days. `events` and `hidden` tell which ids are still known.
export function plannerFor(
  event: Station,
  planners: Planner[],
  events: Station[],
  hidden: string[] = [],
) {
  const days = eventDays(event);
  return (
    planners.find((p) => p.event === String(event.id)) ??
    planners.find((p) => {
      const rounds = p.groups.flatMap((g) => g.rounds);
      return (
        !event.promo &&
        rounds.length > 0 &&
        rounds.every((r) => days.includes(r.day)) &&
        !hidden.includes(p.event) &&
        !events.some((e) => String(e.id) === p.event)
      );
    })
  );
}
// Every page gets the planners for its links, and those only need Praew's rounds.
export const onlyPraew = (planners: Planner[]) =>
  planners.map((p) => ({
    ...p,
    others: !isHers(p),
    groups: p.groups.map((g) => ({
      ...g,
      rounds: g.rounds
        .filter((r) => r.members.includes(praew))
        .map((r) => ({ ...r, members: [praew] })),
    })),
  }));

// One member at one activity in one round: what a fan picks.
export type Slot = {
  // What a plan remembers. It outlives a new name for the activity and a new end of the round.
  key: string;
  group: PlanGroup;
  member: string;
  day: string;
  start: string;
  end?: string;
  lane?: number;
  // The last minute to join the queue.
  closes?: string;
};
// Her shows as rounds, so they stand in line with them.
export const showsOf = (planner: Planner) =>
  (planner.shows ?? []).map(({ name, ...at }): Slot => ({
    key: ["show", at.day, at.start].join(" "),
    group: { id: "show", activity: name, options: [], tone: 6, rounds: [] },
    member: praew,
    ...at,
  }));
export const isShow = (slot: Slot) => slot.group.id === "show";
const minutes = (time: string) =>
  Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
export function closesAt(planner: Planner, group: PlanGroup, r: PlanRound) {
  const early = group.queue ?? group.options.length > 0;
  if (!planner.closes || !early || !r.end) return undefined;
  const last = minutes(r.end) - planner.closes;
  return last > minutes(r.start)
    ? String(Math.floor(last / 60)).padStart(2, "0") +
        ":" +
        String(last % 60).padStart(2, "0")
    : undefined;
}
export const slotKey = (
  group: Pick<PlanGroup, "id">,
  round: Pick<PlanRound, "day" | "start">,
  member: string,
) => [group.id, round.day, round.start, member].join(" ");
export const slotsIn = (planner: Planner, group: PlanGroup, r: PlanRound) =>
  r.members.map((member): Slot => ({
    key: slotKey(group, r, member),
    group,
    member,
    day: r.day,
    start: r.start,
    end: r.end,
    lane: r.lane,
    closes: closesAt(planner, group, r),
  }));
// Where to go for a round. The lane stays in one piece.
export const placeOf = ({ group, lane }: Slot) =>
  group.activity + (lane ? " เลน\u00a0" + lane : "");
// In the order of the day.
export const slotsOf = (planner: Planner) =>
  planner.groups
    .flatMap((group) => group.rounds.flatMap((r) => slotsIn(planner, group, r)))
    .sort((a, b) => (a.day + a.start).localeCompare(b.day + b.start));
// Whether nobody but Praew is known to be there, so there is nothing to plan.
export const isHers = (planner: Planner) =>
  slotsOf(planner).every((s) => s.member === praew);
export const daysOf = (list: { day: string }[]) =>
  [...new Set(list.map((r) => r.day))].sort();

// The moment in Thailand. A round without an end lasts an hour.
export type When = Pick<PlanRound, "day" | "start" | "end">;
export const startOf = (r: When) =>
  Date.parse(r.day + "T" + r.start + ":00+07:00");
export const endOf = (r: When) =>
  r.end ? Date.parse(r.day + "T" + r.end + ":00+07:00") : startOf(r) + 3600000;

export const stateOf = (r: When, now: number) =>
  endOf(r) <= now ? "past" : startOf(r) <= now ? "now" : undefined;

export const coming = (slots: Slot[], now: number) =>
  slots.filter((s) => endOf(s) > now);
// When the rounds of one time close, said once as the booths close together.
export const closesOf = (slots: Slot[]) =>
  [...new Set(slots.flatMap((s) => s.closes ?? []))].join(" / ");
// Whether the queue of a round has closed already.
export const isClosed = (
  { day, closes }: Pick<Slot, "day" | "closes">,
  now: number,
) => Boolean(closes) && Date.parse(day + "T" + closes + ":00+07:00") <= now;

// How many times for each ticket option, or [1] where there are none.
export type Picks = Record<string, number[]>;
export const timesOf = (picked?: number[]) =>
  (picked ?? []).reduce((sum, n) => sum + n, 0);
export const ticketsOf = ({ options }: PlanGroup, picked?: number[]) =>
  options.reduce((sum, o, i) => sum + o.tickets * (picked?.[i] ?? 0), 0);
// What a pick takes: 2 ใบ, 1 แก้ว, or nothing.
export function amountOf(group: PlanGroup, picked?: number[]) {
  const tickets = ticketsOf(group, picked),
    bought = group.sells ? timesOf(picked) : 0;
  return [
    tickets && tickets + " ใบ",
    bought && bought + " " + group.sells!.unit,
  ]
    .filter(Boolean)
    .join(" · ");
}
export const chosenOf = (slots: Slot[], picks: Picks) =>
  slots.filter((s) => timesOf(picks[s.key]));

// What the picks come to, the tickets apart from everything else that is paid for.
export type Costs = {
  tickets: number;
  ticketBaht: number;
  extras: { sale: Sale; count: number; baht: number }[];
  total: number;
  // Whether a price is not that of this event.
  about: boolean;
};
export function costsOf(planner: Planner, slots: Slot[], picks: Picks): Costs {
  const extras = new Map<string, Costs["extras"][number]>();
  let tickets = 0;
  for (const { key, group } of chosenOf(slots, picks)) {
    tickets += ticketsOf(group, picks[key]);
    const sale = group.sells;
    if (!sale) continue;
    const sum = extras.get(sale.name) ?? { sale, count: 0, baht: 0 };
    const count = timesOf(picks[key]);
    sum.count += count;
    sum.baht += count * (sale.price ?? 0);
    extras.set(sale.name, sum);
  }
  const list = [...extras.values()];
  const ticketBaht = tickets * (planner.price ?? 0);
  return {
    tickets,
    ticketBaht,
    extras: list,
    total: list.reduce((sum, e) => sum + e.baht, ticketBaht),
    about: list.some((e) => e.sale.like && e.baht > 0),
  };
}

// A round where everybody there sells something, so fans look for others to share a bill with.
export type PartyRound = When & {
  // What a party remembers. It outlives a change of who is there.
  key: string;
  group: PlanGroup;
  members: string[];
  closes?: string;
};
export const partyRounds = (planner: Planner) =>
  planner.groups
    .filter((g) => g.sells)
    .flatMap((group) =>
      group.rounds
        .filter((r) => r.members.length > 1)
        .map((r): PartyRound => ({
          key: [group.id, r.day, r.start, r.lane].filter(Boolean).join(" "),
          group,
          members: r.members,
          day: r.day,
          start: r.start,
          end: r.end,
          closes: closesAt(planner, group, r),
        })),
    )
    .sort((a, b) => (a.day + a.start).localeCompare(b.day + b.start));
// The planners with nothing but those rounds. Each activity keeps its colour.
export const onlyParties = (planners: Planner[]) =>
  planners.map((p) => ({
    ...p,
    groups: p.groups
      .map((g, i) => ({ ...g, tone: g.tone ?? i % 8 }))
      .filter((g) => g.sells),
  }));

// The times of a day, whatever the activity, each with everybody who is there.
export type Band = When & { slots: Slot[] };
export function bandsOf(slots: Slot[]) {
  const bands = new Map<string, Band>();
  for (const s of slots) {
    const time = s.day + s.start + (s.end ?? "");
    const { day, start, end } = s;
    if (!bands.has(time)) bands.set(time, { day, start, end, slots: [] });
    bands.get(time)!.slots.push(s);
  }
  return [...bands.values()];
}
