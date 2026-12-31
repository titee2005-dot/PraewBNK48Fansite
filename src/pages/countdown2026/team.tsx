import Head from "next/head";
import { Team } from "@/countdown/Team";

export default function Page() {
  return (
    <>
      <Head>
        <title>ทีมงาน · รีวิว 2026 กับแพรว</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <Team />
    </>
  );
}
