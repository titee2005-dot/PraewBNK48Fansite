import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { Post } from "./map/town";
import { keepOwn, pictureOf, readOwn } from "./own";
import { Portrait } from "./Find";
import { Cross } from "./icons";
import { fetchPosts, written } from "./list";

// Everything that was written on the map, together on one wall to scroll through: a card for each
// person, with their animal looking over it.
export function Wall({
  letters,
  onClose,
}: {
  // Null while they are on their way.
  letters: Post[] | null;
  // Only when the wall lies over the map. On its own page a link leads there.
  onClose?: () => void;
}) {
  const [full, setFull] = useState<string | null>(null);
  const shut = useCallback(() => setFull(null), []);
  const columns = useColumns();
  const [mine] = useState(() => new Set(readOwn().map((own) => own.id)));

  return (
    <section
      role={onClose && "dialog"}
      aria-label={onClose && "จดหมายถึงแพรว"}
      className={"wall" + (onClose ? " over" : "")}
    >
      <header>
        <span aria-hidden="true" className="postbox" />
        <div>
          <h1>จดหมายถึงแพรว</h1>
          {!!letters?.length && <p>{letters.length} ฉบับ</p>}
        </div>
        {onClose ? (
          <button
            type="button"
            className="small"
            aria-label="ปิดจดหมาย"
            autoFocus
            onClick={onClose}
          >
            <Cross />
          </button>
        ) : (
          <Link href="/countdown2026" prefetch={false} className="toMap">
            ดูแผนที่
          </Link>
        )}
      </header>
      <div aria-hidden="true" className="lamps" />
      {letters?.length ? (
        <div className="cards">
          {share(letters, columns).map((column, c) => (
            <ul key={c}>
              {column.map((post, i) => (
                <Wish
                  key={post.id}
                  post={post}
                  paper={(c * 2 + i) % 6}
                  right={(c + i) % 2 > 0}
                  mine={mine.has(post.id)}
                  onFull={setFull}
                />
              ))}
            </ul>
          ))}
        </div>
      ) : (
        <p role="status" className="none">
          {letters ? "ยังไม่มีจดหมาย" : "กำลังเปิดจดหมาย"}
        </p>
      )}
      {full && <Full src={full} onClose={shut} />}
    </section>
  );
}

function Wish({
  post,
  paper,
  right,
  mine,
  onFull,
}: {
  post: Post;
  paper: number;
  right: boolean;
  mine: boolean;
  onFull: (src: string) => void;
}) {
  const picture = pictureOf(post);
  const [width, height] = post.photo ?? [4, 3];
  return (
    <li className={right ? "wish right" : "wish"}>
      <Portrait look={post.look} height={64} />
      <article className={"paper" + paper}>
        <h2>
          {post.name}
          {mine && <span className="mine">ของฉัน</span>}
        </h2>
        {picture && (
          <button
            type="button"
            aria-label={"ดูภาพเต็มจาก " + post.name}
            onClick={() => onFull(picture)}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={picture}
              alt=""
              loading="lazy"
              style={{ aspectRatio: Math.max(width / height, 3 / 4) }}
            />
          </button>
        )}
        {post.text && <p>{post.text}</p>}
      </article>
    </li>
  );
}

// A picture alone on the whole screen. A tap or Escape puts it away.
export function Full({ src, onClose }: { src: string; onClose: () => void }) {
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.stopImmediatePropagation();
      onClose();
    };
    addEventListener("keydown", press, true);
    return () => removeEventListener("keydown", press, true);
  }, [onClose]);
  return (
    <button
      type="button"
      className="full"
      aria-label="ปิดภาพ"
      autoFocus
      onClick={onClose}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" />
    </button>
  );
}

const fitting = () =>
  innerWidth < 700
    ? innerWidth < 340
      ? 1
      : 2
    : Math.min(5, Math.floor((Math.min(innerWidth, 1320) - 20) / 250));
function useColumns() {
  const [columns, setColumns] = useState(() =>
    typeof window === "undefined" ? 2 : fitting(),
  );
  useEffect(() => {
    const look = () => setColumns(fitting());
    look();
    addEventListener("resize", look);
    return () => removeEventListener("resize", look);
  }, []);
  return columns;
}
// The next card always goes where the wall is shortest, so the order stays from top to bottom.
// How tall a card will be is only guessed here, in widths of a column.
function share(letters: Post[], columns: number) {
  const wall = Array.from({ length: columns }, () => ({
    tall: 0,
    cards: [] as Post[],
  }));
  for (const post of letters) {
    const to = wall.reduce((a, b) => (b.tall < a.tall - 0.01 ? b : a));
    const [width, height] = post.photo ?? [1, 0];
    to.cards.push(post);
    to.tall +=
      0.62 +
      Math.min(height / width, 4 / 3) * 0.9 +
      post.text
        .split("\n")
        .reduce((sum, line) => sum + Math.ceil(line.length / 19) * 0.15, 0);
  }
  return wall.map(({ cards }) => cards);
}

// The page with only the wall, light enough to send to somebody.
export function WallPage() {
  const [letters, setLetters] = useState<Post[] | null>(null);
  useEffect(() => {
    let over = false;
    let timer: ReturnType<typeof setTimeout>;
    const ask = async () => {
      const answer = await fetchPosts();
      if (over) return;
      if (answer) {
        keepOwn(new Set(answer.posts.map((post) => post.id)));
        setLetters(written(answer.posts));
      } else timer = setTimeout(ask, 4000);
    };
    ask();
    return () => {
      over = true;
      clearTimeout(timer);
    };
  }, []);
  return (
    <main>
      <Wall letters={letters} />
    </main>
  );
}
