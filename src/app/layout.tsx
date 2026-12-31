import { Analytics } from "@vercel/analytics/next";
import localFont from "next/font/local";
import { SmoothScroll } from "@/components/Effects";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { SiteContent } from "@/components/SiteContent";
import { mergePlanners } from "@/lib/content";
import { onlyPraew } from "@/lib/planner";
import { pageContent } from "@/lib/store";
import { planners } from "@/content/planners";
import { base, siteName } from "@/content/site";
import "./style.css";
import "./journey.css";
import "./media.css";
import "./express.css";
import "./community.css";
import "./cinema.css";
import "./social.css";
import "./directory.css";
import "./stations.css";
import "./line.css";
import "./night.css";
// The bar and the menu of every page have the passport's button.
import "@/components/passport/checkin.css";
const display = localFont({
  src: "../../node_modules/@fontsource-variable/fredoka/files/fredoka-latin-wght-normal.woff2",
  variable: "--display",
  display: "swap",
  preload: false,
  weight: "300 700",
});
const script = localFont({
  src: "../../node_modules/@fontsource-variable/caveat/files/caveat-latin-wght-normal.woff2",
  variable: "--script",
  display: "swap",
  preload: false,
  weight: "400 700",
});
// Thai beside Caveat, which has no Thai letters. It comes in one weight.
const hand = localFont({
  src: "./fonts/sriracha-thai.woff2",
  variable: "--hand",
  display: "swap",
  preload: false,
  weight: "400 700",
});
const body = localFont({
  src: "../../node_modules/@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2",
  variable: "--body",
  display: "swap",
  weight: "200 1000",
});
const thai = localFont({
  src: "../../node_modules/@fontsource-variable/noto-sans-thai/files/noto-sans-thai-thai-wght-normal.woff2",
  variable: "--thai",
  display: "swap",
});
export const metadata = {
  metadataBase: new URL(base),
  title: {
    default: siteName + " · Praew BNK48 Fansite",
    template: "%s | " + siteName,
  },
  description:
    "ออกเดินทางไปกับแพรว BNK48 ผ่านผลงานเพลง ตารางกิจกรรม และความทรงจำของแฟนคลับ",
  twitter: { card: "summary_large_image" },
  openGraph: {
    siteName,
    images: ["/images/praew/share.jpg"],
    locale: "th_TH",
    type: "website",
  },
};
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  // This goes to the browser whole. Hidden letters must not, so SavedLetters hands over the rest.
  const all = await pageContent();
  const content = {
    ...all,
    letters: [],
    planners: onlyPraew(mergePlanners(planners, all.planners)),
  };
  return (
    <html
      lang="th"
      suppressHydrationWarning
      className={[
        display.variable,
        script.variable,
        hand.variable,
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
        <SiteContent value={content}>
          <SmoothScroll>
            <Header />
            <main id="main">{children}</main>
          </SmoothScroll>
        </SiteContent>
        <Footer />
        {/* Counts visits. Its script is only there on Vercel. */}
        {process.env.VERCEL && <Analytics />}
      </body>
    </html>
  );
}
