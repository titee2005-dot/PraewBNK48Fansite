import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Arrivals } from "@/components/Arrivals";
import { Community } from "@/components/Community";
import { Gallery } from "@/components/Gallery";
import { Hero } from "@/components/Hero";
import { Journey } from "@/components/Journey";
import { Library } from "@/components/Media";
import { Profile } from "@/components/Profile";
import { SavedLetters } from "@/components/SavedLetters";
import { LatestStories } from "@/components/SavedStories";
import { Series } from "@/components/Series";
import { Social } from "@/components/Social";
import { Schedule } from "@/components/Stations";
import "@/components/arrivals.css";
import { channels, member } from "@/content/archive";
import { base, sections, siteName } from "@/content/site";

export const metadata = { alternates: { canonical: "/" } };

// `link` is the page behind "ดูทั้งหมด", at `href` if the section has no page of its own.
// Leave it out when the section is already complete.
const chapters = [
  {
    section: "schedule",
    title: "Next Destination",
    label: "ตารางกิจกรรม",
    link: "ดูตารางทั้งหมด",
    content: <Schedule compact />,
  },
  {
    section: "about",
    title: "Meet Praew",
    label: "รู้จักแพรว",
    content: <Profile />,
  },
  {
    section: "journey",
    title: "Praew Express",
    label: "สถานีความทรงจำ",
    link: "ดูทุกสถานี",
    content: <Journey />,
  },
  {
    section: "discography",
    title: "Featured Music",
    label: "เพลงและการแสดง",
    link: "ดูผลงานเพลงทั้งหมด",
    content: <Library compact music />,
  },
  {
    section: "series",
    title: "Shock Me Girls",
    label: "ซีรีส์ของแพรว",
    link: "ดูคลิปซีรีส์ทั้งหมด",
    href: "/videos?kind=Shock+Me+Girls",
    content: <Series />,
  },
  {
    section: "gallery",
    title: "Captured Memories",
    label: "อัลบั้มภาพ",
    link: "เปิดแกลเลอรี",
    content: <Gallery compact />,
  },
  {
    section: "videos",
    title: "More with Praew",
    label: "คอนเทนต์จาก BNK48",
    link: "ดูวิดีโอทั้งหมด",
    content: <Library compact />,
  },
  {
    section: "letters",
    title: "Letters from Praew",
    label: "รวมโพสต์จาก iAM48",
    content: <SavedLetters />,
  },
  {
    section: "follow",
    title: "Follow Praew",
    label: "ช่องทางติดตาม",
    content: (
      <>
        <LatestStories />
        <Social />
      </>
    ),
  },
  {
    section: "fanprojects",
    title: "Fan Community",
    label: "พื้นที่แฟนคลับ",
    content: <Community />,
  },
];
const schema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      name: siteName,
      alternateName: "Praew BNK48 Fansite",
      url: base,
      inLanguage: "th",
    },
    {
      "@type": "Person",
      name: member.english,
      alternateName: [member.name, "Praew BNK48"],
      birthDate: member.birthday,
      image: base + member.image.src,
      memberOf: { "@type": "MusicGroup", name: "BNK48" },
      sameAs: [member.url, channels.instagram, channels.tiktok, channels.app],
    },
  ],
};
export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
      />
      <Hero />
      <Arrivals />
      {chapters.map(({ section, title, label, link, href, content }, i) => (
        <section
          className={"chapterBand band-" + section}
          key={section}
          aria-labelledby={"heading-" + i}
        >
          <div
            className="chapter"
            id={sections[section]}
            data-section={section}
            tabIndex={-1}
          >
            <div className="stopTitle">
              <p>
                <span>
                  <b lang="en">STATION {String(i + 1).padStart(2, "0")}</b>
                  {label}
                </span>
              </p>
              <h2 id={"heading-" + i} lang="en">
                {title}
              </h2>
            </div>
            {content}
            {link && (
              <Link className="more allLink" href={href ?? "/" + section}>
                {link}
                <ArrowRight size={18} aria-hidden />
              </Link>
            )}
          </div>
        </section>
      ))}
    </>
  );
}
