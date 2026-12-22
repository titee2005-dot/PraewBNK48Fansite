import { Library } from "@/components/Media";
import Link from "next/link";
import { Hero } from "@/components/Shell";
import { Profile, Journey, Social, Community } from "@/components/Archive";
import { Schedule } from "@/components/Stations";
import { Gallery } from "@/components/Gallery";
import { ArrowUpRight } from "lucide-react";
import { member } from "@/content/archive";
import { sections } from "@/content/site";
const labels = [
  "ตารางกิจกรรม",
  "รู้จักแพรว",
  "สถานีความทรงจำ",
  "เพลงและการแสดง",
  "อัลบั้มภาพ",
  "คอนเทนต์จาก BNK48",
  "ช่องทางติดตาม",
  "พื้นที่แฟนคลับ",
];
export default function Home() {
  const chapters = [
    ["Next Destination", "schedule", <Schedule key="s" compact />],
    ["Meet Praew", "about", <Profile key="p" />],
    ["Praew Express", "journey", <Journey key="j" />],
    ["Featured Music", "discography", <Library key="m" compact music />],
    ["Captured Memories", "gallery", <Gallery key="g" />],
    ["More with Praew", "videos", <Library key="v" compact />],
    ["Follow Praew", "", <Social key="f" />],
    ["Fan Community", "fanprojects", <Community key="c" />],
  ] as const;
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Person",
            name: member.english,
            alternateName: member.name,
            birthDate: member.birthday,
            sameAs: member.url,
          }),
        }}
      />
      <Hero />
      {chapters.map(([title, url, content], i) => (
        <section
          className={"chapterBand band-" + (url || "social")}
          key={title}
          aria-labelledby={"heading-" + i}
        >
          <div
            className="chapter"
            id={sections[url || "follow"]}
            data-section={url || "follow"}
            tabIndex={-1}
          >
            <div className="stopTitle">
              <p>{labels[i]}</p>
              <h2 id={"heading-" + i}>{title}</h2>
            </div>
            {content}
            {url && url !== "fanprojects" && (
              <Link className="more allLink" href={"/" + url}>
                {
                  [
                    "View all events",
                    "About Praew",
                    "Explore all stations",
                    "Discography",
                    "Open gallery",
                    "All videos",
                    "",
                  ][i]
                }
                <ArrowUpRight size={18} />
              </Link>
            )}
          </div>
        </section>
      ))}
    </>
  );
}
