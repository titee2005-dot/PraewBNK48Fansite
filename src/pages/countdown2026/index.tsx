import Head from "next/head";
import { base } from "@/content/site";
import { Town } from "@/countdown/Town";

const title = "รีวิว 2026 กับแพรว";
const description =
  "เขียนถึงปี 2026 กับแพรว BNK48 แล้วนับถอยหลังข้ามปีไปด้วยกัน แฟนๆ ทำเอง โดย Beside Praew";

// The address is only known on the server.
export const getStaticProps = () => ({ props: { base } });
export default function Page({ base }: { base: string }) {
  const address = base + "/countdown2026";
  const picture = base + "/images/countdown2026/share.jpg";
  return (
    <>
      <Head>
        <title>{title}</title>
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
