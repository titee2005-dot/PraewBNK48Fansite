import { useEffect, useRef, useState } from "react";
import type { Animal } from "./map/live";
import { cells, pickUrl, wears } from "./map/looks";
import { tells, type Someone } from "./map/town";
import { Cross, Letter } from "./icons";

// The animal of a look, from the front, as in the list of costumes. Without a height all of it is there.
export function Portrait({ look, height }: { look: string; height?: number }) {
  const [kind, coat, wear] = look.split("-");
  const { w, h, n } = cells[kind];
  const row = wears.findIndex((q) => q.id === wear);
  const top = row * h + (height ? 4 : 0);
  return (
    <span
      aria-hidden="true"
      className="portrait"
      style={{
        width: w,
        height: height ?? h,
        // All of them take the same room, so the names stand in line.
        marginInline: (60 - w) / 2,
        background: `url(${pickUrl(kind, coat)}) ${-(n - 1) * w}px ${-top}px no-repeat`,
      }}
    />
  );
}

// The same name can be typed with or without spaces, in small or big letters.
const plain = (text: string) =>
  text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s\u200b-\u200d]+/g, "");
const nameOf = (who: Someone) => who.pair?.join(" กับ ") ?? who.name ?? "";

// Everybody on the map by name. One's own come first, then the newest.
export function Find({
  people,
  onClose,
  onFind,
}: {
  people: Animal<Someone>[];
  onClose: () => void;
  onFind: (animal: Animal<Someone>) => void;
}) {
  const [query, setQuery] = useState("");
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    list.current?.scrollTo(0, 0);
  }, [query]);
  const wanted = plain(query);
  const rank = ({ c }: Animal<Someone>) =>
    (wanted && !plain(nameOf(c)).startsWith(wanted) ? 0 : 4) +
    (c.pair ? 2 : c.mine ? 1 : 0);
  const found = people
    .filter(({ c }) => plain(nameOf(c)).includes(wanted))
    .sort(
      (a, b) => rank(b) - rank(a) || (b.c.post?.at ?? 0) - (a.c.post?.at ?? 0),
    );
  return (
    <section role="dialog" aria-label="ค้นหาตัวละคร" className="find">
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          if (wanted && found[0]) onFind(found[0]);
        }}
      >
        <input
          type="text"
          enterKeyHint="search"
          autoComplete="off"
          autoFocus
          aria-label="ชื่อที่อยากหา"
          placeholder="พิมพ์ชื่อที่อยากหา"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <button
          type="button"
          className="small"
          aria-label="ปิดการค้นหา"
          onClick={onClose}
        >
          <Cross />
        </button>
      </form>
      {found.length ? (
        <ul ref={list}>
          {found.map((animal) => (
            <li key={animal.c.post?.id ?? animal.c.id}>
              <button type="button" onClick={() => onFind(animal)}>
                {animal.c.pair ? (
                  <span aria-hidden="true" className="portrait both" />
                ) : (
                  <Portrait look={animal.c.id} height={60} />
                )}
                <span className="who">{nameOf(animal.c)}</span>
                {animal.c.mine ? (
                  <span className="mine">ของฉัน</span>
                ) : (
                  tells(animal.c) && <Letter />
                )}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p role="status">ไม่เจอชื่อนี้บนแผนที่</p>
      )}
    </section>
  );
}
