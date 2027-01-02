"use client";
import {
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
  type DragEvent,
  type MouseEvent,
} from "react";
import {
  ChevronDown,
  CircleAlert,
  CircleCheck,
  ExternalLink,
  Heart,
  ImagePlus,
  LoaderCircle,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { dateText } from "@/components/useSchedule";
import type { Station } from "@/content/events";
import { roster } from "@/content/members";
import { planners as fixedPlanners } from "@/content/planners";
import { eventDays, plannerFor, praew, type Planner } from "@/lib/planner";
import { memberIn, sameActivity, type FoundName } from "@/lib/timetable";
import * as actions from "./actions";
import type { Result } from "./actions";
import { imageTypes, type Runner } from "./AdminPanel";
import { readTimetable, stopReading, type Table } from "./readTimetable";
import { ask } from "@/components/ask";
import "./planner-editor.css";

// Where a name is on the picture, in percent.
type Place = { left: number; top: number; width: number; height: number };
type Cell = { id: string; name: string; unsure?: boolean; place?: Place };
type DraftRound = {
  id: string;
  day: string;
  start: string;
  end: string;
  lane?: number;
  cells: Cell[];
};
type Draft = {
  id: string;
  activity: string;
  // Goes once the name is changed by hand.
  short?: string;
  options: { name: string; tickets: string }[];
  // What is sold there apart from tickets. `like` goes once the price is changed by hand.
  sells: { name: string; price: string; unit?: string; like?: string };
  note: string;
  queue?: boolean;
  tone?: number;
  rounds: DraftRound[];
  // The pictures that were put in together with this one.
  batch?: string;
  // The picture it was read from. It never leaves this browser.
  url?: string;
  table?: Table;
  state?: "reading" | "failed";
};
const newId = () => crypto.randomUUID().slice(0, 8);
const dayName = new Intl.DateTimeFormat("th-TH", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const isTime = (value: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
const byTime = (a: DraftRound, b: DraftRound) =>
  (a.day + a.start).localeCompare(b.day + b.start);
const blankOptions = () => [{ name: "", tickets: "" }];
const noSale = { name: "", price: "" };

const draftsOf = (planner?: Planner): Draft[] =>
  (planner?.groups ?? []).map((g) => ({
    id: g.id,
    activity: g.activity,
    short: g.short,
    options: g.options.length
      ? g.options.map((o) => ({
          name: o.name ?? "",
          tickets: String(o.tickets),
        }))
      : blankOptions(),
    sells: {
      name: g.sells?.name ?? "",
      price: String(g.sells?.price ?? ""),
      unit: g.sells?.unit,
      like: g.sells?.like,
    },
    note: g.note ?? "",
    queue: g.queue,
    tone: g.tone,
    rounds: g.rounds.map((r) => ({
      id: newId(),
      day: r.day,
      start: r.start,
      end: r.end ?? "",
      lane: r.lane,
      cells: r.members.map((name) => ({ id: newId(), name })),
    })),
  }));
const planText = (
  event: string,
  drafts: Draft[],
  price: string,
  closes: string,
  planner?: Planner,
) =>
  JSON.stringify({
    event,
    name: planner?.name,
    source: planner?.source,
    color: planner?.color,
    noPicture: planner?.noPicture,
    price,
    closes,
    groups: drafts.map(
      ({ id, activity, short, options, sells, note, queue, tone, rounds }) => ({
        id,
        activity,
        short,
        sells,
        note,
        queue,
        tone,
        options: options.filter((o) => o.tickets),
        rounds: rounds
          .map(({ day, start, end, lane, cells }) => ({
            day,
            start,
            end,
            lane,
            members: cells.map((c) => c.name).filter(Boolean),
          }))
          .filter((r) => r.members.length),
      }),
    ),
  });

function placeOf({ x0, y0, x1, y1 }: FoundName["box"], table: Table): Place {
  const room = (y1 - y0) * 0.45;
  return {
    left: ((x0 - room) / table.width) * 100,
    top: ((y0 - room) / table.height) * 100,
    width: ((x1 - x0 + room * 2) / table.width) * 100,
    height: ((y1 - y0 + room * 2) / table.height) * 100,
  };
}
// One activity for a sheet, or one for each booth on it.
function read(table: Table) {
  const booths = new Map<string, DraftRound[]>();
  for (const found of table.names(roster)) {
    const booth = found.activity ?? "";
    const rounds = booths.get(booth) ?? [];
    booths.set(booth, rounds);
    const day = found.day ?? "",
      start = found.start ?? "";
    let round = rounds.find((r) => r.day === day && r.start === start);
    if (!round) {
      round = { id: newId(), day, start, end: found.end ?? "", cells: [] };
      rounds.push(round);
    }
    round.cells.push({
      id: newId(),
      name: found.name,
      unsure: found.unsure,
      place: placeOf(found.box, table),
    });
  }
  if (!booths.size) booths.set("", []);
  return [...booths].map(([booth, rounds]) => ({
    activity: booth || table.title(),
    rounds: rounds.sort(byTime),
  }));
}
// A member cannot be in two places at once, so one of the two was misread.
function clashes(drafts: Draft[]) {
  const seen = new Set<string>(),
    twice = new Set<string>();
  for (const r of drafts.flatMap((d) => d.rounds))
    for (const { name } of r.cells) {
      const key = r.day + r.start + name;
      if (name && r.start && seen.has(key)) twice.add(key);
      seen.add(key);
    }
  return twice;
}

export const mayLeave = async (unsaved: boolean) =>
  !unsaved || ask("ตารางที่แก้ยังไม่ได้บันทึก ทิ้งไปเลยไหม?", "ทิ้ง");

export function PlannerEditor({
  events,
  planners,
  runner,
  unsaved,
  setUnsaved,
}: {
  events: Station[];
  planners: Planner[];
  runner: Runner;
  // Whether something would be lost by leaving.
  unsaved: boolean;
  setUnsaved: (unsaved: boolean) => void;
}) {
  const [today] = useState(() =>
    new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10),
  );
  const planned = (e: Station) => plannerFor(e, planners, events);
  // Coming events, soonest first, then the past ones that have a planner.
  const choices = [
    ...events
      .filter((e) => !e.promo && (e.endDate ?? e.date) >= today)
      .sort((a, b) => a.date.localeCompare(b.date)),
    ...events.filter((e) => (e.endDate ?? e.date) < today && planned(e)),
  ];
  const [picked, setPicked] = useState(String(choices[0]?.id ?? ""));
  const event = choices.find((e) => String(e.id) === picked) ?? choices[0];
  if (!event)
    return <p>ยังไม่มีงานที่กำลังจะมาถึง เพิ่มงานในแท็บ “กิจกรรม” ก่อน แล้วกลับมาที่นี่</p>;
  return (
    <>
      <label className="planPick">
        งาน
        <select
          value={picked}
          onChange={async (e) => {
            const next = e.target.value;
            if (await mayLeave(unsaved)) setPicked(next);
          }}
        >
          {choices.map((e) => (
            <option key={e.id} value={String(e.id)}>
              {dateText(e, true)} · {e.title}
              {planned(e) ? " ✓" : ""}
            </option>
          ))}
        </select>
      </label>
      <Editor
        key={String(event.id)}
        event={event}
        planner={planned(event)}
        runner={runner}
        setUnsaved={setUnsaved}
      />
      <datalist id="planMembers">
        {roster.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
    </>
  );
}

function Editor({
  event,
  planner,
  runner,
  setUnsaved,
}: {
  event: Station;
  planner?: Planner;
  runner: Runner;
  setUnsaved: (unsaved: boolean) => void;
}) {
  const [days] = useState(() => eventDays(event));
  const id = planner?.event ?? String(event.id);
  const [drafts, setDrafts] = useState(() => draftsOf(planner));
  const [price, setPrice] = useState(String(planner?.price ?? ""));
  const [closes, setCloses] = useState(String(planner?.closes ?? ""));
  const [over, setOver] = useState(false);
  // What is saved, to tell whether anything changed since.
  const text = planText(id, drafts, price, closes, planner);
  const [kept, setKept] = useState(text);
  const [ran, setRan] = useState(false);
  // The timetable that comes with the site is what is left when the saved one goes.
  const fixed = fixedPlanners.find((p) => p.event === id);
  const saved = planner && JSON.stringify(planner) !== JSON.stringify(fixed);
  const dirty = text !== kept;
  useEffect(() => {
    setUnsaved(dirty);
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, setUnsaved]);
  const root = useRef<HTMLDivElement>(null);
  const urls = useRef<string[]>([]);
  const reading = drafts.filter((d) => d.state === "reading").length;
  const twice = clashes(drafts);
  const count = drafts.reduce(
    (sum, d) =>
      sum +
      d.rounds.reduce((n, r) => n + r.cells.filter((c) => c.name).length, 0),
    0,
  );
  const change = useCallback(
    (id: string, next: (draft: Draft) => Partial<Draft>) =>
      setDrafts((now) =>
        now.map((d) => (d.id === id ? { ...d, ...next(d) } : d)),
      ),
    [],
  );
  const remove = useCallback(
    (id: string) => setDrafts((now) => now.filter((d) => d.id !== id)),
    [],
  );

  // A sheet of an activity that is already here is its new version: the rounds change, and what
  // was entered by hand and the plans of fans stay. Two sheets put in together are two activities,
  // so when they seem to have one name for the same days, that name was misread.
  function finish(id: string, batch: string, url: string, table: Table) {
    const found = read(table);
    setDrafts((now) => {
      const fresh: Draft[] = [];
      const next = [...now];
      for (const { activity, rounds } of found) {
        const old = next.findIndex(
          (d) => d.id !== id && !d.state && sameActivity(d.activity, activity),
        );
        const covered = new Set(rounds.map((r) => r.day));
        const twin =
          next[old]?.batch === batch &&
          next[old].rounds.some((r) => covered.has(r.day));
        if (old >= 0 && !twin) {
          // It may be the sheet of another day.
          const others = next[old].rounds
            .filter((r) => !covered.has(r.day))
            .map((r) => ({
              ...r,
              cells: r.cells.map((c) => ({ ...c, place: undefined })),
            }));
          next[old] = {
            ...next[old],
            rounds: [...others, ...rounds].sort(byTime),
            batch,
            url,
            table,
          };
        } else
          fresh.push({
            id: newId(),
            activity: twin ? "" : activity,
            options: blankOptions(),
            sells: noSale,
            note: "",
            rounds,
            batch,
            url,
            table,
          });
      }
      return next.flatMap((d) => (d.id === id ? fresh : [d]));
    });
  }
  function addFiles(files: Iterable<File>) {
    const batch = newId();
    const known = event.title + " " + event.venue;
    for (const file of files) {
      if (!file.type.startsWith("image/")) continue;
      const id = newId();
      const url = URL.createObjectURL(file);
      urls.current.push(url);
      setDrafts((now) => [
        ...now,
        {
          id,
          activity: "",
          options: blankOptions(),
          sells: noSale,
          note: "",
          url,
          state: "reading",
          rounds: [],
        },
      ]);
      readTimetable(file, days, known).then(
        (table) => finish(id, batch, url, table),
        (error) => {
          console.error("[timetable]", error);
          change(id, () => ({ state: "failed" }));
        },
      );
    }
  }
  const latest = useRef(addFiles);
  useEffect(() => {
    latest.current = addFiles;
  });
  useEffect(() => {
    const made = urls.current;
    const paste = (e: ClipboardEvent) => {
      if (e.clipboardData?.files.length) latest.current(e.clipboardData.files);
    };
    document.addEventListener("paste", paste);
    return () => {
      document.removeEventListener("paste", paste);
      made.forEach((url) => URL.revokeObjectURL(url));
      stopReading();
    };
  }, []);

  async function save(): Promise<Result> {
    const missing = root.current?.querySelector<HTMLElement>(
      "[aria-invalid='true']",
    );
    if (missing) {
      const closed = missing.closest<HTMLElement>("[data-open='false']");
      closed?.querySelector<HTMLElement>("[aria-expanded]")?.click();
      setTimeout(() => missing.focus(), 60);
      return {
        ok: false,
        message: "ยังมีช่องว่างหรือเวลาไม่ถูก แก้ช่องที่ขอบแดงก่อน",
      };
    }
    const saved = await actions.savePlanner(text);
    if (saved.ok) setKept(text);
    return saved;
  }

  return (
    <div className="planEditor" ref={root}>
      <label
        className="planDrop"
        data-over={over}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e: DragEvent) => {
          e.preventDefault();
          setOver(false);
          addFiles(e.dataTransfer.files);
        }}
      >
        <ImagePlus aria-hidden />
        <strong>ใส่ภาพตาราง</strong>
        <span>
          กดเลือก ลากมาวาง หรือกด Ctrl+V ได้หลายภาพ เว็บจะอ่านกิจกรรม รอบ
          และชื่อเมมเบอร์ทุกคนให้เอง
        </span>
        <input
          type="file"
          accept={imageTypes}
          multiple
          onChange={(e) => {
            addFiles([...(e.target.files ?? [])]);
            e.target.value = "";
          }}
        />
      </label>

      {drafts.map((draft) => (
        <Group
          key={draft.id}
          draft={draft}
          days={days}
          twice={[...twice]
            .filter((key) =>
              draft.rounds.some((r) =>
                r.cells.some((c) => r.day + r.start + c.name === key),
              ),
            )
            .join("|")}
          change={change}
          remove={remove}
        />
      ))}
      <button
        type="button"
        className="planManual"
        onClick={() =>
          setDrafts((now) => [
            ...now,
            {
              id: newId(),
              activity: "",
              options: blankOptions(),
              sells: noSale,
              note: "",
              rounds: [blankRound(days[0])],
            },
          ])
        }
      >
        <Plus size={17} aria-hidden /> เพิ่มกิจกรรมเอง (ไม่มีภาพ)
      </button>

      <div className="adminCard planMore">
        <label>
          ราคาบัตรใบละ (บาท)
          <input
            type="number"
            min={0}
            inputMode="numeric"
            placeholder="ไม่ใส่ก็ได้"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
        </label>
        <label>
          ปิดรับแถวก่อนหมดรอบ (นาที)
          <input
            type="number"
            min={0}
            max={120}
            inputMode="numeric"
            placeholder="ไม่ใส่ก็ได้"
            value={closes}
            onChange={(e) => setCloses(e.target.value)}
          />
        </label>
      </div>

      <div className="planSave">
        <button
          type="button"
          className="btn"
          disabled={runner.busy || reading > 0}
          onClick={() => {
            setRan(true);
            runner.run(save);
          }}
        >
          {runner.busy
            ? "กำลังบันทึก…"
            : reading
              ? `กำลังอ่านภาพ เหลือ ${reading} ภาพ…`
              : `บันทึกขึ้นเว็บ (${count} ชื่อ)`}
        </button>
        <a
          href={"/planner?event=" + encodeURIComponent(String(event.id))}
          target="_blank"
        >
          ดูหน้า Planner <ExternalLink size={15} aria-hidden />
        </a>
        {saved && (
          <button
            type="button"
            className="planDelete"
            disabled={runner.busy || reading > 0}
            onClick={async () => {
              const question = fixed
                ? `ลบตารางที่บันทึกไว้ของ “${event.title}” แล้วกลับไปใช้ตารางที่มากับเว็บ?`
                : `ลบ Planner ของ “${event.title}” ถาวร?`;
              if (!(await ask(question, "ลบ"))) return;
              setRan(true);
              runner.run(
                () => actions.deletePlanner(id),
                () => {
                  const left = draftsOf(fixed),
                    cost = String(fixed?.price ?? ""),
                    early = String(fixed?.closes ?? "");
                  setDrafts(left);
                  setPrice(cost);
                  setCloses(early);
                  setKept(planText(id, left, cost, early));
                },
              );
            }}
          >
            <Trash2 size={16} aria-hidden />{" "}
            {fixed ? "กลับไปใช้ตารางเดิม" : "ลบทั้งหมด"}
          </button>
        )}
        {ran && !runner.busy && runner.result && !runner.result.ok ? (
          <p role="alert">{runner.result.message}</p>
        ) : dirty ? (
          !runner.busy && !reading && <p>มีการแก้ไขที่ยังไม่ได้บันทึก</p>
        ) : (
          ran && !runner.busy && <p data-ok>{runner.result?.message}</p>
        )}
      </div>
    </div>
  );
}

const blankRound = (day = ""): DraftRound => ({
  id: newId(),
  day,
  start: "",
  end: "",
  cells: [{ id: newId(), name: "" }],
});

// Typed the way it stands on the sheet: 24 hours, whatever the language of the browser.
function TimeField({
  label,
  value,
  required = false,
  change,
}: {
  label: string;
  value: string;
  required?: boolean;
  change: (value: string) => void;
}) {
  return (
    <input
      className="planTime"
      inputMode="numeric"
      autoComplete="off"
      maxLength={5}
      placeholder={required ? "13:30" : "ถึง"}
      aria-label={label}
      aria-invalid={value ? !isTime(value) : required}
      value={value}
      onChange={(e) => change(e.target.value)}
      onBlur={() => {
        // 1330, 13.30 and 9:00 are all clear enough.
        const [, h, m] = /^(\d{1,2})\D?(\d\d)$/.exec(value.trim()) ?? [];
        if (h) change(h.padStart(2, "0") + ":" + m);
      }}
    />
  );
}

const Group = memo(function Group({
  draft,
  days,
  twice,
  change: changeAny,
  remove,
}: {
  draft: Draft;
  days: string[];
  twice: string;
  change: (id: string, next: (draft: Draft) => Partial<Draft>) => void;
  remove: (id: string) => void;
}) {
  const { id, table, rounds, state, options, url } = draft;
  const clash = new Set(twice.split("|"));
  const cells = rounds.flatMap((r) => r.cells.map((c) => ({ ...c, round: r })));
  const doubtful = (c: Cell, r: DraftRound) =>
    Boolean(c.unsure || (c.name && clash.has(r.day + r.start + c.name)));
  const named = cells.filter((c) => c.name).length;
  const look = cells.filter((c) => doubtful(c, c.round)).length;
  const hers = cells.filter((c) => c.name === praew).length;
  // Open where there is something to do. The rest is a line each.
  const [opened, setOpen] = useState<boolean>();
  const open = opened ?? (!draft.activity || !named || look > 0);
  const [at, setAt] = useState<string>();
  const place = cells.find((c) => c.id === at)?.place;
  const root = useRef<HTMLElement>(null);
  const change = (next: (draft: Draft) => Partial<Draft>) =>
    changeAny(id, next);
  const editRound = (
    round: string,
    next: (r: DraftRound) => Partial<DraftRound>,
  ) =>
    change((d) => ({
      rounds: d.rounds.map((r) => (r.id === round ? { ...r, ...next(r) } : r)),
    }));
  const editCell = (round: string, cell: string, next: Partial<Cell>) =>
    editRound(round, (r) => ({
      cells: r.cells.map((c) => (c.id === cell ? { ...c, ...next } : c)),
    }));
  const focusCell = (cell: string) =>
    requestAnimationFrame(() =>
      root.current
        ?.querySelector<HTMLInputElement>(`[data-cell="${cell}"]`)
        ?.focus(),
    );
  // A tap on the picture opens the name there, or adds one that was missed.
  function tap(e: MouseEvent<HTMLButtonElement>) {
    if (!table || !e.detail) return;
    const known = (e.target as HTMLElement).dataset.place;
    if (known) return focusCell(known);
    const frame = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - frame.left) / frame.width) * table.width;
    const y = ((e.clientY - frame.top) / frame.height) * table.height;
    const { day = "", start = "", end = "" } = table.spotAt(x, y);
    const [w, h] = [table.width * 0.035, table.width * 0.008];
    const cell: Cell = {
      id: newId(),
      name: "",
      place: placeOf({ x0: x - w, x1: x + w, y0: y - h, y1: y + h }, table),
    };
    change((d) => {
      const round = d.rounds.find((r) => r.day === day && r.start === start);
      return {
        rounds: round
          ? d.rounds.map((r) =>
              r === round ? { ...r, cells: [...r.cells, cell] } : r,
            )
          : [...d.rounds, { id: newId(), day, start, end, cells: [cell] }].sort(
              byTime,
            ),
      };
    });
    focusCell(cell.id);
  }
  const shown = [
    ...new Set([
      ...(rounds.some((r) => !r.day) ? [""] : []),
      ...days,
      ...rounds.map((r) => r.day),
    ]),
  ].sort();
  if (state === "reading")
    return (
      <section className="adminCard planGroup" data-open={false}>
        <p className="planState" role="status">
          <LoaderCircle size={19} aria-hidden /> กำลังอ่านภาพ… ภาพละราว 10–20 วินาที
        </p>
      </section>
    );
  return (
    <section className="adminCard planGroup" data-open={open} ref={root}>
      <h3>
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <strong>{draft.activity || "กิจกรรมใหม่"}</strong>
          <span>{named} ชื่อ</span>
          {hers > 0 && (
            <span className="planHers">
              <Heart size={13} aria-hidden /> แพรว {hers} รอบ
            </span>
          )}
          {look > 0 ? (
            <span className="planLook">
              <CircleAlert size={15} aria-hidden /> ต้องดู {look} ช่อง
            </span>
          ) : (
            named > 0 && (
              <CircleCheck className="planFine" size={18} aria-label="ครบแล้ว" />
            )
          )}
          <ChevronDown size={20} aria-hidden />
        </button>
      </h3>
      <div className="planBody" hidden={!open}>
        {state === "failed" && (
          <p className="planState">อ่านภาพนี้ไม่ได้ เพิ่มรอบเองได้ด้านล่าง</p>
        )}
        <div className="planName">
          <label>
            กิจกรรม
            <input
              maxLength={60}
              aria-invalid={!draft.activity.trim()}
              value={draft.activity}
              placeholder="เช่น Snap & Smile!"
              onChange={(e) => {
                const activity = e.target.value;
                change(() => ({ activity, short: undefined }));
              }}
            />
          </label>
          <div className="planOptions">
            {options.map((option, i) => {
              const edit = (next: Partial<typeof option>) =>
                change((d) => ({
                  options: d.options.map((o, n) =>
                    n === i ? { ...o, ...next } : o,
                  ),
                }));
              return (
                <div key={i}>
                  {options.length > 1 && (
                    <label>
                      แบบ
                      <input
                        maxLength={40}
                        placeholder={i ? "Print + Digital" : "Print"}
                        value={option.name}
                        onChange={(e) => edit({ name: e.target.value })}
                      />
                    </label>
                  )}
                  <label>
                    บัตรต่อรอบ
                    <input
                      type="number"
                      min={0}
                      max={99}
                      inputMode="numeric"
                      placeholder="–"
                      value={option.tickets}
                      onChange={(e) => edit({ tickets: e.target.value })}
                    />
                  </label>
                  {i > 0 && (
                    <button
                      type="button"
                      aria-label={`ลบแบบที่ ${i + 1}`}
                      onClick={() =>
                        change((d) => ({
                          options: d.options.filter((_, n) => n !== i),
                        }))
                      }
                    >
                      <X size={17} />
                    </button>
                  )}
                </div>
              );
            })}
            {options.length < 4 && options[0].tickets && (
              <button
                type="button"
                onClick={() =>
                  change((d) => ({
                    options: [...d.options, { name: "", tickets: "" }],
                  }))
                }
              >
                <Plus size={16} aria-hidden /> มีบัตรหลายแบบ
              </button>
            )}
          </div>
          <div className="planSells">
            {(
              [
                ["name", "ขายแยกจากบัตร", "เช่น Hachi Cha"],
                ["price", "ราคาชิ้นละ (บาท)", "–"],
              ] as const
            ).map(([key, label, hint]) => (
              <label key={key}>
                {label}
                <input
                  {...(key === "price"
                    ? {
                        type: "number",
                        min: 0,
                        max: 100000,
                        inputMode: "numeric",
                      }
                    : { maxLength: 40 })}
                  placeholder={hint}
                  value={draft.sells[key]}
                  onChange={(e) => {
                    const value = e.target.value;
                    change((d) => ({
                      sells: {
                        ...d.sells,
                        [key]: value,
                        ...(key === "price" && { like: undefined }),
                      },
                    }));
                  }}
                />
              </label>
            ))}
          </div>
          <label className="planNote">
            หมายเหตุ
            <input
              maxLength={160}
              placeholder="ไม่ใส่ก็ได้ เช่น ใช้คูปองจากร้านขายของ"
              value={draft.note}
              onChange={(e) => {
                const note = e.target.value;
                change(() => ({ note }));
              }}
            />
          </label>
          <label className="planQueue">
            <input
              type="checkbox"
              checked={draft.queue ?? options.some((o) => o.tickets)}
              onChange={(e) => {
                const queue = e.target.checked;
                change(() => ({ queue }));
              }}
            />
            ปิดรับแถวก่อนหมดรอบ
          </label>
        </div>
        <div className="planTable" data-picture={Boolean(url)}>
          {url && (
            <div className="planSheet">
              {/* The name being checked, large enough to read. */}
              {place && (
                <div
                  className="planZoom"
                  aria-hidden
                  style={{
                    backgroundImage: `url(${url})`,
                    ...zoomOn(place, table!),
                  }}
                />
              )}
              <button
                type="button"
                disabled={!table}
                onClick={tap}
                aria-label="ภาพตาราง แตะชื่อเพื่อแก้หรือเพิ่ม"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="" />
                {cells.map(
                  (c) =>
                    c.place && (
                      <i
                        key={c.id}
                        data-place={c.id}
                        data-look={doubtful(c, c.round) || !c.name}
                        data-hers={c.name === praew}
                        data-at={c.id === at}
                        style={{
                          left: c.place.left + "%",
                          top: c.place.top + "%",
                          width: c.place.width + "%",
                          height: c.place.height + "%",
                        }}
                      />
                    ),
                )}
              </button>
              {table && <small>แตะชื่อในภาพเพื่อแก้ หรือแตะชื่อที่ไม่มีกรอบเพื่อเพิ่ม</small>}
            </div>
          )}
          <div className="planRows">
            {shown.map((day) => (
              <div key={day} className="planDay">
                <h4>{day ? dayName.format(new Date(day)) : "ยังไม่รู้วัน"}</h4>
                <ul>
                  {rounds.map((r, i) => {
                    if (r.day !== day) return null;
                    const label = `รอบที่ ${i + 1}`;
                    return (
                      <li key={r.id}>
                        <div className="planWhen">
                          {!day && (
                            <select
                              aria-label={"วันของ" + label}
                              aria-invalid
                              value=""
                              onChange={(e) => {
                                const day = e.target.value;
                                editRound(r.id, () => ({ day }));
                              }}
                            >
                              <option value="">เลือกวัน</option>
                              {days.map((d) => (
                                <option key={d} value={d}>
                                  {dayName.format(new Date(d))}
                                </option>
                              ))}
                            </select>
                          )}
                          <TimeField
                            label={"เวลาเริ่ม" + label}
                            required
                            value={r.start}
                            change={(start) =>
                              editRound(r.id, () => ({ start }))
                            }
                          />
                          <span aria-hidden>–</span>
                          <TimeField
                            label={"เวลาจบ" + label}
                            value={r.end}
                            change={(end) => editRound(r.id, () => ({ end }))}
                          />
                        </div>
                        <div className="planCells">
                          {r.cells.map((c) => (
                            <input
                              key={c.id}
                              data-cell={c.id}
                              data-look={doubtful(c, r)}
                              data-hers={c.name === praew}
                              list="planMembers"
                              autoComplete="off"
                              maxLength={30}
                              aria-label={"ชื่อใน" + label}
                              placeholder={c.unsure ? "อ่านไม่ออก" : "ชื่อ"}
                              value={c.name}
                              onFocus={(e) => {
                                setAt(c.id);
                                e.target.select();
                              }}
                              onChange={(e) =>
                                editCell(r.id, c.id, { name: e.target.value })
                              }
                              onBlur={() => {
                                // Somebody looked at it, which is what it was marked for.
                                const typed = c.name.trim();
                                const hit = memberIn(typed, roster);
                                editCell(r.id, c.id, {
                                  name: hit?.sure ? hit.name : typed,
                                  unsure: false,
                                });
                              }}
                            />
                          ))}
                          <button
                            type="button"
                            aria-label={"เพิ่มชื่อใน" + label}
                            title="เพิ่มชื่อ"
                            onClick={() => {
                              const cell = { id: newId(), name: "" };
                              editRound(r.id, (r) => ({
                                cells: [...r.cells, cell],
                              }));
                              focusCell(cell.id);
                            }}
                          >
                            <Plus size={16} />
                          </button>
                          <button
                            type="button"
                            aria-label={"ลบ" + label}
                            title="ลบรอบนี้"
                            onClick={() =>
                              change((d) => ({
                                rounds: d.rounds.filter((x) => x.id !== r.id),
                              }))
                            }
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
                {day && (
                  <button
                    type="button"
                    className="planAdd"
                    onClick={() =>
                      change((d) => ({
                        rounds: [...d.rounds, blankRound(day)],
                      }))
                    }
                  >
                    <Plus size={15} aria-hidden /> เพิ่มรอบ
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
        <button
          type="button"
          className="planOut"
          onClick={async () => {
            if (!named || (await ask(`เอา “${draft.activity}” ออก?`, "เอาออก")))
              remove(id);
          }}
        >
          <Trash2 size={16} aria-hidden /> เอากิจกรรมนี้ออก
        </button>
      </div>
    </section>
  );
});
// Shows a strip of the picture about eight names wide around one place.
function zoomOn({ left, top, width, height }: Place, table: Table) {
  const wide = 26;
  const high = (wide / 5) * (table.width / table.height);
  const at = (middle: number, part: number) =>
    Math.min(100, Math.max(0, ((middle - part / 2) / (100 - part)) * 100)) +
    "%";
  return {
    backgroundSize: (100 / wide) * 100 + "% auto",
    backgroundPosition:
      at(left + width / 2, wide) + " " + at(top + height / 2, high),
  };
}
