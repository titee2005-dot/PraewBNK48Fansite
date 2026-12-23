export const member = {
  name: "แพรวา ศิริวัฒนศักดิกุล",
  english: "Praewa Siriwattanasakdikul",
  team: "BNK48 Team BIII",
  generation: "6th Generation",
  birthday: "2008-05-23",
  likes: "สุนัข แฮมสเตอร์ เนื้อย่าง พาสต้า บานอฟฟี่ ชีสพาย มัทฉะ และชาไทย",
  hobbies: "ดูหนัง ซีรีส์ การ์ตูน และอะนิเมะ ทำขนม และเล่นกับสุนัข",
  url: "https://www.bnk48.com/index.php?memberId=126&page=listMembers",
  // From her birthday fanmeet on 20 December 2026.
  image: {
    src: "/images/praew/birthday-bouquet.webp",
    alt: "แพรว BNK48 กอดช่อดอกไม้ในงานวันเกิด",
    width: 1365,
    height: 2048,
    credit: "Beside Praew",
    source: "https://x.com/BesidePraewTH/status/2135246781000860033",
  },
};
// Her own words on stage and in her live, from the captions of each clip with the filler words left out.
// \u2060 keeps มาหา together at the end of a line.
// Under each: the event and the day she said it.
// Each link opens the clip she says it in, at that moment where the site allows it.
export const sayings = [
  {
    text: "การที่หนูได้อยู่กับแฟนคลับ มันทำให้หนูอยากเป็นไอดอลตลอดไปเลย",
    from: "General Election · 14 พ.ย. 2026",
    url: "https://www.youtube.com/watch?v=UqknsQ_MwP0&t=79s",
  },
  {
    text: "แฟนคลับบางคนก็มีงานทำ หรือบางคนก็มีการบ้าน แต่ทุกคนก็มา\u2060หากัน ขนาดมีงานทำยังจะมา\u2060หากัน หนูรู้สึกดีใจมากเลยนะ",
    from: "Bon Odori · 26 ก.ค. 2026",
    url: "https://www.tiktok.com/@1yearmiracle/video/7667028858830376199",
  },
  {
    text: "ขอบคุณทุกคนมากๆ ถ้าไม่มีทุกคน ก็ไม่มีหนูวันนี้จริงๆ",
    from: "Birthday Fanmeet · 20 ธ.ค. 2026",
    url: "https://www.tiktok.com/@plaitiang/video/7722220728900128020",
  },
  {
    text: "หนูก็ยังอยากอยู่ข้างๆ ทุกคนตลอดไป",
    from: "iAM48 Live · 26 ส.ค. 2026",
    url: "https://www.youtube.com/watch?v=9wEohJwQ65Q&t=235s",
  },
];
export const channels = {
  instagram: "https://www.instagram.com/praew.bnk48.official/",
  tiktok: "https://www.tiktok.com/@.praewbnk48",
  app: "https://app.bnk48.com/members/bnk48/praew",
};
// Published in the footer of the fanbase's own site.
export const fanbase = {
  x: "https://x.com/BesidePraewTH",
  instagram: "https://www.instagram.com/besidepraew_th",
  chat: "https://line.me/ti/g2/CYcx-ElViT1weTRMXZNsx0EDIWZQiAyvULhhgw",
};
export type Clip = {
  date: string;
  id: string;
  title: string;
  kind: string;
  info: string;
  release?: "Single" | "Album" | "OST";
  songId?: string;
  stream?: string;
};
export const clips: Clip[] = [
  {
    date: "2025-10-09",
    title: "Meet the 6th Generation",
    id: "VR1nJLx4xpw",
    kind: "Introduction",
    info: "ทำความรู้จักแพรวผ่านคลิปแนะนำสมาชิกรุ่นที่ 6 ของ BNK48",
  },
  {
    date: "2025-10-11",
    title: "จะยังไงก็รักเธอ",
    id: "jRVOQHriw2w",
    kind: "Music Video",
    info: "เพลงเดบิวต์รุ่นที่ 6 ในซิงเกิลที่ 20 ของ BNK48",
    release: "Single",
  },
  {
    date: "2025-11-02",
    title: "คำสารภาพที่ไม่คาดฝัน",
    id: "a5bPbwk0F7k",
    kind: "Music Video",
    info: "Masaka no Confession เพลงหลักของซิงเกิลที่ 20 ของ BNK48",
    release: "Single",
  },
  {
    date: "2026-02-14",
    title: "Scrapbook with Praew",
    id: "WjRwmh22uUw",
    kind: "Official Content",
    info: "แพรวชวนเปิดสมุดสแครปบุ๊กในตอน สารพัดของกุ๊กกิ๊ก",
  },
  {
    date: "2026-03-27",
    title: "แค่เพียงมีเธอ",
    id: "GZDde4_izAw",
    kind: "Music Video",
    info: "Kimi-iru เพลงพิเศษไทย–ญี่ปุ่นร่วมกับ Tatuya Ishii และลำไย ไหทองคำ",
    release: "Single",
  },
  {
    date: "2026-05-30",
    title: "Ponytail to Shushu",
    id: "g3RrDbY7FEk",
    kind: "Music Video",
    info: "เพลงหลักของอัลบั้มที่ 6 ของ BNK48",
    release: "Album",
  },
  {
    date: "2026-09-26",
    title: "Heart to Heart",
    id: "sQCTIxoHdTg",
    kind: "Official Content",
    info: "วิดีโอของแพรว ทีม BIII ในการเลือกตั้ง BNK48 & CGM48 ปี 2026",
  },
  {
    date: "2026-10-03",
    title: "อยากจะไปกับเธอ",
    id: "qdBtGpZl_jE",
    kind: "Music Video",
    info: "ร่วมเป็นเซ็มบัตสึเพลงหลักของซิงเกิลพิเศษ BNK48 & CGM48",
    release: "Single",
  },
  {
    date: "2026-11-25",
    title: "สาวหมวย",
    id: "Xh4bwdMVq14",
    kind: "Music Video",
    info: "เพลงประกอบซีรีส์ Shock Me Girls ซีซัน 2 รักช็อตใจ ยัยช็อตฟีล",
    release: "OST",
  },
];
// The song the Music page opens on: อยากจะไปกับเธอ.
export const firstSong = "qdBtGpZl_jE";
export const projects: {
  title: string;
  status: "Active" | "Completed";
  url: string;
  description: string;
  album?: string;
}[] = [];
export const watch = (id: string) => "https://www.youtube.com/watch?v=" + id;
