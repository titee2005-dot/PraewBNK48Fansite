import { videos } from "./videos";

// Interviews to read. Praew answers in each of them: her words are in interviewText.ts under
// `slug`. `info` is told in our own words. `href` leads to the page that made it, and the
// cover belongs to that page. The clips are the kind "Interview" in videos.ts.
export type Article = {
  slug: string;
  date: string;
  outlet: string;
  title: string;
  info: string;
  // Who was asked along with her.
  guests: string;
  href: string;
  image: string;
};
export const articles: Article[] = [
  {
    slug: "bnk48-10th-anniversary",
    date: "2026-12-30",
    outlet: "THE STANDARD",
    title: "BNK48 ก้าวสู่ปีที่ 10",
    info: "ปีแรกของการเป็นไอดอล ความประหม่าที่ลดลง และเรื่องที่แพรวอยากทำต่อในปี 2027",
    guests: "ฮูพ แพนเค้ก แจนรี่ และอาหลี",
    href: "https://thestandard.co/bnk48-10th-anniversary-interview/",
    image:
      "https://thestandard.co/wp-content/uploads/2026/12/bnk48-10th-anniversary-interview.jpg",
  },
  {
    slug: "shock-me-girls",
    date: "2026-03-14",
    outlet: "THE STANDARD",
    title: "Shock Me Girls ซีรีส์ GL สุดจอย",
    info: "แพรวเล่าถึงมินตรา ตัวละครที่รับบท มุมมองเรื่องความรัก และวีรกรรมแกล้งพี่ตอนเด็ก",
    guests: "โมเน่ต์ มารีน มิริน เมล และเกรป",
    href: "https://thestandard.co/shock-me-girl-gl-idols/",
    image:
      "https://thestandard.co/wp-content/uploads/2026/03/shock-me-girl-gl.jpg",
  },
  {
    slug: "bnk48-6th-generation",
    date: "2025-11-23",
    outlet: "THE STANDARD",
    title: "BNK48 6th Generation",
    info: "วันที่ได้เป็นสมาชิก ความกังวลเพราะเริ่มจากศูนย์ และช่วงที่แพรวร้องไห้หนักที่สุด",
    guests: "เพื่อนร่วมรุ่นที่ 6",
    href: "https://thestandard.co/bnk48-6th-generation-hope-dreams/",
    image:
      "https://thestandard.co/wp-content/uploads/2025/11/bnk48-6th-generation-hope.jpg",
  },
];
export const talks = videos.filter((clip) => clip.kind === "Interview");
// Everything she was asked, newest first.
export const interviews = [...articles, ...talks].sort((a, b) =>
  b.date.localeCompare(a.date),
);
