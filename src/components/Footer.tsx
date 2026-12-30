import Link from "next/link";
import { Heart } from "lucide-react";
import { channels } from "@/content/archive";
import { openPages, siteName, type Page } from "@/content/site";
import { external } from "./BrandMark";
import { LocalTrain } from "./TrainArt";

const links = (
  [
    ["special", "ของที่ระลึก"],
    ["guestbook", "โปสการ์ดถึงแพรว"],
    ["privacy", "ความเป็นส่วนตัวและเครดิต"],
  ] as [Page, string][]
).filter(([slug]) => openPages.includes(slug));
export function Footer() {
  return (
    <footer>
      <div className="lastTrain">
        <LocalTrain />
      </div>
      <div className="footerLinks">
        {links.length > 0 && (
          <nav aria-label="ลิงก์ท้ายหน้า">
            {links.map(([slug, label]) => (
              <Link key={slug} href={"/" + slug}>
                {label}
              </Link>
            ))}
          </nav>
        )}
        <nav aria-label="ช่องทางของแพรว" lang="en">
          <a href={channels.instagram} {...external}>
            Instagram
          </a>
          <a href={channels.tiktok} {...external}>
            TikTok
          </a>
          <a href={channels.app} {...external}>
            iAM48
          </a>
        </nav>
      </div>
      <p>
        <span lang="en">{siteName} · Unofficial Fansite</span>
        <br />
        เว็บไซต์แฟนคลับเพื่อสนับสนุนแพรว ไม่มีส่วนเกี่ยวข้องกับ BNK48 หรือ iAM
      </p>
      <p className="madeWith" lang="en">
        © {new Date().getFullYear()} {siteName} · Made with
        <Heart size={14} fill="currentColor" role="img" aria-label="love" />
        by BNK_Story
      </p>
    </footer>
  );
}
