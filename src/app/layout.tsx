import localFont from "next/font/local";
import { Header, Effects, Rail } from "@/components/Shell";
import { base } from "@/content/site";
import "./style.css";
import "./journey.css";
import "./media.css";
import "./express.css";
import "./community.css";
import "./cinema.css";
import "./social.css";
import "./subpages.css";
import "./directory.css";
import "./stations.css";
const display = localFont({
  src: "../../node_modules/@fontsource-variable/fredoka/files/fredoka-latin-wght-normal.woff2",
  variable: "--display",
  weight: "300 700",
});
const script = localFont({
  src: "../../node_modules/@fontsource-variable/caveat/files/caveat-latin-wght-normal.woff2",
  variable: "--script",
  weight: "400 700",
});
const body = localFont({
  src: "../../node_modules/@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2",
  variable: "--body",
  weight: "200 1000",
});
const thai = localFont({
  src: "../../node_modules/@fontsource-variable/noto-sans-thai/files/noto-sans-thai-thai-wght-normal.woff2",
  variable: "--thai",
});
export const metadata = {
  metadataBase: new URL(base),
  title: {
    default: "Somewhere with Praew. | Praew BNK48 Fansite",
    template: "%s | Praew BNK48 Fansite",
  },
  description:
    "ออกเดินทางไปกับแพรว BNK48 ผ่านผลงานเพลง ตารางกิจกรรม และความทรงจำของแฟนคลับ",
  alternates: { canonical: "/" },
  openGraph: {
    images: ["/images/praew/bow.jpg"],
    locale: "th_TH",
    type: "website",
  },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="th"
      suppressHydrationWarning
      className={[
        display.variable,
        script.variable,
        body.variable,
        thai.variable,
      ].join(" ")}
    >
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{document.documentElement.dataset.theme=localStorage.getItem('journey-theme')||(matchMedia('(prefers-color-scheme: dark)').matches?'night':'day')}catch{}`,
          }}
        />
        <a className="skip" href="#main">
          ข้ามไปเนื้อหา
        </a>
        <Header />
        <Effects />
        <main id="main">{children}</main>
        <footer>
          <Rail />
          <p>
            Somewhere with Praew. · Unofficial fansite
            <br />
            เว็บไซต์แฟนคลับเพื่อสนับสนุนแพรว ไม่มีส่วนเกี่ยวข้องกับ BNK48 หรือ iAM
          </p>
        </footer>
      </body>
    </html>
  );
}
