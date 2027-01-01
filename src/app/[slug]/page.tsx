import { StationTimeline, Schedule } from "@/components/Stations";
import { Interviews } from "@/components/Interviews";
import { Library } from "@/components/Media";
import {
  pages,
  contact,
  photos,
  type Page,
  openPages,
  sections,
  pageMeta,
} from "@/content/site";
import { PhotoCredit } from "@/components/PhotoCredit";
import { notFound } from "next/navigation";
import { Suspense } from "react";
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
import { Passport } from "@/components/passport/Passport";
import { PlannerPage } from "@/components/planner/PlannerPage";
import { planners as fixedPlanners } from "@/content/planners";
import { mergePlanners } from "@/lib/content";
import { Profile } from "@/components/Profile";
import { SavedStories } from "@/components/SavedStories";
import { Social } from "@/components/Social";
import { Birthday, Projects } from "@/components/Projects";
import "../subpages.css";
import { Gallery } from "@/components/Gallery";
import { pageContent } from "@/lib/store";
type Props = { params: Promise<{ slug: Page }> };
export const generateStaticParams = () => openPages.map((slug) => ({ slug }));
export const dynamicParams = false;
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  if (!openPages.includes(slug)) notFound();
  return pageMeta(
    "/" + slug,
    pages[slug][0],
    pages[slug][1] + " · Praew BNK48",
    slug === "gallery" || slug === "discography"
      ? "/images/praew/roadshow-white.webp"
      : undefined,
  );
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
  if (!openPages.includes(slug)) notFound();
  const planners =
    slug === "planner"
      ? mergePlanners(fixedPlanners, (await pageContent()).planners)
      : [];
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
    interviews: <Interviews />,
    stories: <SavedStories />,
    fanprojects: (
      <div className="projectPanel">
        <HeartHandshake size={36} />
        <Projects />
      </div>
    ),
    birthday: <Birthday />,
    schedule: <Schedule />,
    planner: (
      <Suspense fallback={<div className="eventLoading" aria-busy="true" />}>
        <PlannerPage planners={planners} />
      </Suspense>
    ),
    passport: <Passport />,
    ticket: <Souvenir mode="ticket" />,
    guestbook: <Souvenir mode="guestbook" />,
    special: (
      <Directory
        items={["passport", "ticket", "guestbook", "birthday", "fanprojects"]}
      />
    ),
    gallery: <Gallery />,
    privacy: (
      <article className="policy">
        <h3>ข้อมูลของคุณ</h3>
        <p>
          ธีม ตราประทับ และแผนใน Planner เก็บใน localStorage ของเบราว์เซอร์
          ส่วนสถานะฉากเปิดอยู่ใน sessionStorage ลบได้โดยล้างข้อมูลเว็บไซต์ในเบราว์เซอร์
          โปสการ์ดและตั๋วสร้างในเครื่อง ไม่มีการส่งให้ศิลปิน
        </p>
        <p>
          ภาพปกวิดีโอโหลดจาก YouTube และเมื่อกดเล่น เบราว์เซอร์จะเชื่อมต่อ YouTube
          ในโหมดเพิ่มความเป็นส่วนตัว
        </p>
        <p>
          โพสต์จาก Instagram และ TikTok จะโหลดเมื่อเลื่อนมาใกล้ส่วนติดตาม
          แพลตฟอร์มเหล่านี้อาจใช้คุกกี้ตามการตั้งค่าของคุณ
        </p>
        <h3 id="photography">ภาพและเนื้อหา</h3>
        {photos.map((photo) => (
          <p key={photo.src}>
            {photo.alt}
            <br />
            <PhotoCredit photo={photo} />
          </p>
        ))}
        <p>
          รูปเมมเบอร์ใน Planner มาจากเว็บไซต์ทางการของ{" "}
          <a href="https://www.bnk48.com/index.php?page=members">BNK48</a> และ{" "}
          <a href="https://www.cgm48official.com/">CGM48</a>
        </p>
        <p>
          เว็บไซต์ปรับขนาด บีบอัด และจัดกรอบภาพตามหน้าจอ
          การใช้ภาพไม่ได้หมายถึงการรับรองเว็บไซต์โดยช่างภาพหรือ BNK48
        </p>
        <p>
          ข้อมูลสมาชิกและวิดีโออ้างอิงจาก BNK48 ตามลิงก์ในแต่ละหน้า
          ลิขสิทธิ์สื่อภายนอกเป็นของเจ้าของผลงาน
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
        ["videos", "interviews", "discography", "journey"].includes(slug)
          ? "inner mediaPage"
          : "inner"
      }
    >
      {slug !== "schedule" && (
        <div className="mast">
          <Link className="backHome" href={"/#" + (sections[slug] || "home")}>
            <ArrowLeft size={16} />
            หน้าแรก
          </Link>
          <p className="label">{pages[slug][1]}</p>
          <h1 lang="en">{pages[slug][0]}</h1>
          <TrainFront className="mastTrain" aria-hidden size={28} />
        </div>
      )}
      {content[slug]}
    </div>
  );
}
