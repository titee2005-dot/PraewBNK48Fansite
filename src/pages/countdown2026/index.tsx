import Head from "next/head";
import { base } from "@/content/site";
import { About } from "@/countdown/About";
import { firstOnes } from "@/countdown/map/live";
import { mapArt } from "@/countdown/map/looks";
import { newYear } from "@/countdown/map/time";
import { Town } from "@/countdown/Town";

// The pictures of the town start loading right away, while the code is still on its way. Which ones,
// night or day, is decided as in phaseAt().
const pictures = JSON.stringify(firstOnes(0).map((name) => mapArt(name, "?")));
const early = `(function(){var t=Date.now(),h=new Date(t+252e5).getUTCHours(),k=t>${newYear}&&h>5&&h<18?"m":"n";${pictures}.forEach(function(u){var i=new Image;i.fetchPriority="high";i.src=u.replace("?",k)})})()`;

// The address is only known on the server.
export const getStaticProps = () => ({ props: { base } });
export default function Page({ base }: { base: string }) {
  return (
    <>
      <About
        address={base + "/countdown2026"}
        title="รีวิว 2026 กับแพรว"
        description="เขียนถึงปี 2026 กับแพรว BNK48 แล้วนับถอยหลังข้ามปีไปด้วยกัน แฟนๆ ทำเอง โดย Beside Praew"
        picture={base + "/images/countdown2026/share.jpg"}
      />
      <Head>
        <script dangerouslySetInnerHTML={{ __html: early }} />
      </Head>
      <Town />
    </>
  );
}
