import Head from "next/head";
import { Team } from "@/countdown/Team";

export default function Page() {
  return (
    <>
      <Head>
        <title>ทีมงาน · รถไฟอวยพรวันเกิดแพรว</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <Team at="/praew19thbirthday" list="wishes" name="ขบวน" />
    </>
  );
}
