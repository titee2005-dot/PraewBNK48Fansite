import Head from "next/head";
import { base } from "@/content/site";
import { firstOnes } from "@/countdown/map/live";
import { mapArt } from "@/countdown/map/looks";
import { newYear } from "@/countdown/map/time";
import { Town } from "@/countdown/Town";

const title = "รีวิว 2026 กับแพรว";
const description =
  "เขียนถึงปี 2026 กับแพรว BNK48 แล้วนับถอยหลังข้ามปีไปด้วยกัน แฟนๆ ทำเอง โดย Beside Praew";

// The pictures of the town start loading right away, while the code is still on its way. Which ones,
// night or day, is decided as in phaseAt().
const pictures = JSON.stringify(firstOnes(0).map((name) => mapArt(name, "?")));
const early = `(function(){var t=Date.now(),h=new Date(t+252e5).getUTCHours(),k=t>${newYear}&&h>5&&h<18?"m":"n";${pictures}.forEach(function(u){var i=new Image;i.fetchPriority="high";i.src=u.replace("?",k)})})()`;

// The address is only known on the server.
export const getStaticProps = () => ({ props: { base } });
export default function Page({ base }: { base: string }) {
  const address = base + "/countdown2026";
  const picture = base + "/images/countdown2026/share.jpg";
  return (
    <>
      <Head>
        <title>{title}</title>
        <script dangerouslySetInnerHTML={{ __html: early }} />
        <meta name="description" content={description} />
        <link rel="canonical" href={address} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:url" content={address} />
        <meta property="og:site_name" content="Beside Praew" />
        <meta property="og:type" content="website" />
        <meta property="og:locale" content="th_TH" />
        <meta property="og:image" content={picture} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
        <meta name="twitter:image" content={picture} />
      </Head>
      <Town />
    </>
  );
}
