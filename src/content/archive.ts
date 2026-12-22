
export const member = {
  name: "แพรวา ศิริวัฒนศักดิกุล",
  english: "Praewa Siriwattanasakdikul",
  team: "BNK48 Team BIII",
  generation: "6th Generation",
  birthday: "2008-05-23",
  likes: "สุนัข แฮมสเตอร์ เนื้อย่าง พาสต้า บานอฟฟี่ ชีสพาย มัทฉะ และชาไทย",
  hobbies: "ดูหนัง ซีรีส์ การ์ตูน และอะนิเมะ ทำขนม และเล่นกับสุนัข",
  url: "https://www.bnk48.com/index.php?memberId=126&page=listMembers",
  image:{src:"/images/praew/bow.jpg",alt:"แพรว BNK48 ยิ้มในชุดสีฟ้ากับโบสีเหลือง",width:980,height:980,source:"https://etheremeral.wixstudio.com/48th/member/bnk48/praew"},
};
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
  release?: "Single" | "Album";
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
    date: "2026-02-14",
    title: "Scrapbook with Praew",
    id: "WjRwmh22uUw",
    kind: "Official Content",
    info: "แพรวชวนเปิดสมุดสแครปบุ๊กในตอน สารพัดของกุ๊กกิ๊ก",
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
];
// Separate live recordings from milestone dates in the timeline.
export const performances: Clip[] = [
  {
    date: "2026-10-11",
    id: "A6DEbvOu_q8",
    songId: "qdBtGpZl_jE",
    title: "อยากจะไปกับเธอ",
    kind: "Performance",
    info: "Dance Performance · BNK48 & CGM48",
  },
  {
    date: "2025-10-14",
    id: "crvona55nVc",
    songId: "jRVOQHriw2w",
    title: "จะยังไงก็รักเธอ",
    kind: "Performance",
    info: "เวทีเดบิวต์รุ่นที่ 6 ณ เอ็มบีเค เซ็นเตอร์",
  },
];
export const projects: {
  title: string;
  status: "Active" | "Completed";
  url: string;
  description: string;
  album?: string;
}[] = [];
export const watch = (id: string) => "https://www.youtube.com/watch?v=" + id;
