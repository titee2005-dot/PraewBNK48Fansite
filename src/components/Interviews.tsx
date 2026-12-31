"use client";
import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpenText,
  LayoutGrid,
  Newspaper,
  Play,
} from "lucide-react";
import {
  articles,
  interviews,
  talks,
  type Article,
} from "@/content/interviews";
import { dateLabel } from "@/lib/dateLabel";
import { Player } from "./Media";

const kinds = [
  { name: "ทั้งหมด", Icon: LayoutGrid, list: interviews },
  { name: "บทความ", Icon: Newspaper, list: articles },
  { name: "วิดีโอ", Icon: Play, list: talks },
];

function Reading({
  article,
  featured,
}: {
  article: Article;
  featured?: boolean;
}) {
  const here = "/interviews/" + article.slug;
  return (
    <article className={"screen videoTicket" + (featured ? " feature" : "")}>
      <div className="screenFrame talkFrame">
        <Link href={here} className="thumb" aria-label={"อ่าน " + article.title}>
          <Image
            fill
            sizes={
              featured
                ? "(max-width: 900px) 92vw, 660px"
                : "(max-width: 700px) 92vw, 480px"
            }
            src={article.image}
            alt=""
            loading={featured ? "eager" : "lazy"}
          />
          <span className="playDisc">
            <BookOpenText size={featured ? 23 : 21} />
            <span aria-hidden="true">อ่าน</span>
          </span>
        </Link>
      </div>
      <div className="screenInfo">
        <div>
          <div className="clipMeta">
            <BookOpenText size={17} aria-hidden />
            บทความ
            <span aria-hidden>·</span>
            <time dateTime={article.date}>{dateLabel(article.date)}</time>
          </div>
          <h3>{article.title}</h3>
          <p>{article.info}</p>
        </div>
        <div className="clipActions">
          <a href={article.href} target="_blank" rel="noopener noreferrer">
            <Newspaper size={18} aria-hidden />
            {article.outlet}
            <ArrowUpRight size={16} aria-hidden />
          </a>
        </div>
      </div>
    </article>
  );
}

export function Interviews() {
  const [kind, setKind] = useState(0);
  return (
    <div className="archiveLibrary talksPage">
      <div className="talkKinds" role="group" aria-label="แบบของบทสัมภาษณ์">
        {kinds.map(({ name, Icon, list }, i) => (
          <button
            key={name}
            aria-pressed={i === kind}
            onClick={() => setKind(i)}
          >
            <Icon size={18} aria-hidden />
            {name}
            <small>{list.length}</small>
          </button>
        ))}
      </div>
      {/* The newest one opens the page. */}
      <div className="videoGrid">
        {kinds[kind].list.map((one, i) =>
          "href" in one ? (
            <Reading key={one.href} article={one} featured={!i} />
          ) : (
            <Player key={one.id} clip={one} featured={!i} />
          ),
        )}
      </div>
    </div>
  );
}

// From her profile to the page above, with a look at the newest three.
export function TalksLink() {
  return (
    <Link className="talksLink" href="/interviews">
      <span className="talkCovers" aria-hidden>
        {interviews
          .slice(0, 3)
          .map((one) =>
            "href" in one ? (
              <Image
                key={one.href}
                width={128}
                height={67}
                sizes="112px"
                src={one.image}
                alt=""
              />
            ) : (
              <Image
                key={one.id}
                unoptimized
                width={128}
                height={72}
                src={"https://i.ytimg.com/vi/" + one.id + "/mqdefault.jpg"}
                alt=""
              />
            ),
          )}
      </span>
      <span>
        <strong>บทสัมภาษณ์</strong>
        <small>
          บทความ {articles.length} · วิดีโอ {talks.length}
        </small>
      </span>
      <ArrowRight size={18} aria-hidden />
    </Link>
  );
}
