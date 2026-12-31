import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { articles, type Article as Told } from "@/content/interviews";
import { interviewText } from "@/content/interviewText";
import { dateLabel } from "@/lib/dateLabel";

// An interview to read: only what Praew was asked and said, like stops on a line.
export function Article({ article }: { article: Told }) {
  const { slug, title, date, outlet, guests, href, image } = article;
  const original = { href, target: "_blank", rel: "noopener noreferrer" };
  return (
    <article className="talk">
      <Link className="talkBack" href="/interviews">
        <ArrowLeft size={16} aria-hidden />
        บทสัมภาษณ์ทั้งหมด
      </Link>
      <figure>
        <Image
          src={image}
          width={1200}
          height={628}
          sizes="(max-width: 800px) 92vw, 720px"
          alt={"ภาพปกบทสัมภาษณ์ " + title}
          loading="eager"
          fetchPriority="high"
        />
        <figcaption>ภาพ: {outlet}</figcaption>
      </figure>
      <p className="clipMeta">
        <a {...original}>
          {outlet}
          <ArrowUpRight size={15} aria-hidden />
        </a>
        <span aria-hidden>·</span>
        <time dateTime={date}>{dateLabel(date)}</time>
      </p>
      <h1>{title}</h1>
      <p>เฉพาะส่วนของแพรว จากบทสัมภาษณ์ร่วมกับ{guests}</p>
      <ol className="talkStops">
        {interviewText[slug].map(({ ask, note, say }) => (
          <li key={ask}>
            <h2>{ask}</h2>
            {note && <p className="talkNote">{note}</p>}
            <blockquote cite={href}>
              <Image
                src="/images/members/praew.webp"
                width={36}
                height={36}
                alt="แพรว"
              />
              <div>
                {say.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
            </blockquote>
          </li>
        ))}
      </ol>
      <a className="talkOriginal" {...original}>
        อ่านต้นฉบับที่ {outlet}
        <ArrowUpRight size={18} aria-hidden />
      </a>
      <nav aria-label="บทความอื่น">
        <h2>อ่านต่อ</h2>
        {articles
          .filter((one) => one !== article)
          .map((one) => (
            <Link key={one.slug} href={"/interviews/" + one.slug}>
              <Image
                src={one.image}
                width={1200}
                height={628}
                sizes="112px"
                alt=""
              />
              <span>
                <strong>{one.title}</strong>
                <small>{dateLabel(one.date)}</small>
              </span>
              <ArrowRight size={18} aria-hidden />
            </Link>
          ))}
      </nav>
    </article>
  );
}
