import Head from "next/head";
import { Team } from "@/countdown/Team";
import { channels, contactOf, type Party } from "@/party/party";

// The day and time of a round, whose cups are looked for, and where the writer can be found.
function about(post: object) {
  const party = post as Party;
  return [
    party.round.split(" ").slice(1).join(" "),
    "หา " + (party.seek.join(", ") || "ครบแล้ว"),
    channels[party.by].name + " " + contactOf(party),
    party.note,
  ]
    .filter(Boolean)
    .join("\n");
}
export default function Page() {
  return (
    <>
      <Head>
        <title>ทีมงาน · หาตี้</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <Team at="/hachicha" list="posts" name="หน้าหาตี้" about={about} />
    </>
  );
}
