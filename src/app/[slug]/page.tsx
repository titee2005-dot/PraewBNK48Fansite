import {member} from "@/content/archive";
import {coverPhotos} from "@/content/site";
import { StationTimeline, Schedule } from "@/components/Stations";
import { Library } from "@/components/Media";
import {
  pages,
  contact,
  portraits,
  type Page,
  albums,
  sections,
} from "@/content/site";
import { PhotoCredit } from "@/components/PhotoCredit";
import { notFound } from "next/navigation";
import Link from "next/link";
import {
  ArrowUpRight,
  ArrowLeft,
  BookHeart,
  Ticket,
  Mail,
  Cake,
  HeartHandshake,
  TrainFront,
} from "lucide-react";
import { Souvenir } from "@/components/Travel";
import {
  Profile,
  Social,
  Birthday,
  Projects,
} from "@/components/Archive";
import { Gallery } from "@/components/Gallery";
type Props = { params: Promise<{ slug: Page }> };
export const generateStaticParams = () =>
  Object.keys(pages).map((slug) => ({ slug }));
export const dynamicParams = false;
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  if (!Object.hasOwn(pages, slug)) notFound();
  return {
    title: pages[slug][0],
    description: pages[slug][1] + " · Praew BNK48",
    alternates: { canonical: "/" + slug },
  };
}
const icons = {
  passport: BookHeart,
  ticket: Ticket,
  guestbook: Mail,
  birthday: Cake,
  fanprojects: HeartHandshake,
};
function Directory({ items }: { items: (keyof typeof icons)[] }) {
  return (
    <div className="deskLinks">
      {items.map((key) => {
        const Icon = icons[key];
        return (
          <Link href={"/" + key} key={key}>
            <span>
              <Icon size={23} />
            </span>
            <div>
              {pages[key][0]}
              <small>{pages[key][1]}</small>
            </div>
            <ArrowUpRight size={18} />
          </Link>
        );
      })}
    </div>
  );
}
export default async function PageView({ params }: Props) {
  const { slug } = await params;
  if (!Object.hasOwn(pages, slug)) notFound();
  const content: Record<Page, React.ReactNode> = {
    about: (
      <>
        <Profile />
        <Social />
      </>
    ),
    journey: <StationTimeline />,
    discography: <Library music />,
    videos: <Library />,
    fanprojects: (
      <div className="projectPanel">
        <HeartHandshake size={36} />
        <Projects />
      </div>
    ),
    birthday: <Birthday />,
      schedule: <Schedule />,
    passport: <Souvenir mode="passport" />,
    ticket: <Souvenir mode="ticket" />,
    guestbook: <Souvenir mode="guestbook" />,
    special: (
      <Directory
        items={[
          "passport",
          "ticket",
          "guestbook",
          "birthday",
          "fanprojects",
        ]}
      />
    ),
    gallery: albums.map((a) => <Gallery key={a.slug} album={a} />),
    privacy: (
      <article className="policy">
        <h3>ข้อมูลของคุณ</h3>
        <p>
          ธีมและตราประทับเก็บใน localStorage ของเบราว์เซอร์
          ส่วนสถานะฉากเปิดอยู่ใน sessionStorage ลบได้โดยล้างข้อมูลเว็บไซต์ในเบราว์เซอร์
          โปสการ์ดและตั๋วสร้างในเครื่อง ไม่มีการส่งให้ศิลปิน
        </p>
        <p>
          ภาพปกวิดีโอโหลดจาก YouTube และเมื่อกดเล่น เบราว์เซอร์จะเชื่อมต่อ YouTube
          ในโหมดเพิ่มความเป็นส่วนตัว
        </p>
        <p>
          เมื่อเลื่อนมาที่ช่องทางติดตาม เบราว์เซอร์จะโหลดพรีวิวจาก Instagram และ TikTok
          โดยตรง แพลตฟอร์มเหล่านี้อาจใช้คุกกี้ตามการตั้งค่าของคุณ
        </p>
        <h3 id="photography">ภาพและเนื้อหา</h3>
        <p>ภาพหน้าปกและ Meet Praew</p>{[...coverPhotos,member.image].map(photo=><p key={photo.src}><a className="underline" href={photo.source}>{photo.alt}</a></p>)}<h3>Gallery</h3>{portraits.map((p) => (
          <p key={p.src}>
            <a className="underline" href={p.source}>
              {p.name} · {p.date}
            </a>
            <br />
            <PhotoCredit source={p.source} />
          </p>
        ))}
        <p>
          ภาพแพรวทั้งสองถ่ายโดย Chanokchon เผยแพร่ผ่าน Wikimedia Commons
          ไฟล์ต้นฉบับไม่ผ่านการแต่งภาพ เว็บไซต์ปรับขนาด บีบอัด และจัดกรอบตามหน้าจอ
          ภาพที่ปรับใช้ยังอยู่ภายใต้ CC BY-SA 4.0
          การใช้ภาพไม่ได้หมายถึงการรับรองเว็บไซต์โดยช่างภาพหรือ BNK48
        </p>
        <p>
          ข้อมูลสมาชิกและวิดีโออ้างอิงจาก BNK48
          ตามลิงก์ในแต่ละหน้า ลิขสิทธิ์สื่อภายนอกเป็นของเจ้าของผลงาน
        </p>
        {contact ? (
          <a className="more" href={"mailto:" + contact}>
            แจ้งปัญหาลิขสิทธิ์ · {contact}
          </a>
        ) : (
          <p>ช่องทางแจ้งลิขสิทธิ์ของผู้ดูแลยังไม่เปิดใช้งาน</p>
        )}
      </article>
    ),
  };
  return (
    <div
      data-page={slug}
      className={
        slug === "videos" || slug === "discography" || slug === "journey"
          ? "inner mediaPage"
          : "inner"
      }
    >
      {slug!=="schedule"&&<div className="mast">
        <Link className="backHome" href={"/#" + (sections[slug] || "home")}>
          <ArrowLeft size={16} />
          หน้าแรก
        </Link>
        <p className="label">{pages[slug][1]}</p>
        <h1>{pages[slug][0]}</h1>
        <TrainFront className="mastTrain" aria-hidden size={28} />
      </div>}
      {content[slug]}
    </div>
  );
}
