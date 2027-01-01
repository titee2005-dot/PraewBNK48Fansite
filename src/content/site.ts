import pagePhotos from "./pagePhotos.json";
export const pages = {
  about: ["Meet Praew", "รู้จักแพรว BNK48"],
  journey: ["Station Timeline", "บันทึกการเดินทางของแพรว"],
  discography: ["Discography", "ผลงานเพลงของแพรว"],
  gallery: ["Captured Memories", "อัลบั้มภาพและบันทึกการเดินทาง"],
  videos: ["Video Archive", "คลังวิดีโอของแพรว"],
  interviews: ["Interviews", "รวมบทสัมภาษณ์ของแพรว"],
  stories: ["Stories", "สตอรี่ไอจีของแพรว"],
  schedule: ["Schedule", "ตารางกิจกรรมของแพรว"],
  planner: ["Planner", "วางแผนรอบเจอแพรวและทุกเมมเบอร์"],
  fanprojects: ["Fan Projects", "กิจกรรมจากแฟนคลับ"],
  special: ["Travel Desk", "ของที่ระลึกและบันทึกการเดินทาง"],
  birthday: ["Happy Birthday, Praew.", "ฉลองวันเกิดแพรว"],
  guestbook: ["Postcards to Praew", "เขียนโปสการ์ดถึงแพรว"],
  passport: ["My Passport", "สมุดตราประทับและ Recap ของแฟนคลับ"],
  ticket: ["Journey Ticket", "ออกแบบตั๋วเดินทางของคุณ"],
  privacy: ["Privacy & Credits", "ความเป็นส่วนตัวและเครดิต"],
};
export type Page = keyof typeof pages;
// Taken off the site until they are ready. Remove a name here to bring its page and links back.
export const paused: Page[] = [
  "fanprojects",
  "special",
  "birthday",
  "guestbook",
  "ticket",
  "privacy",
];
export const openPages = (Object.keys(pages) as Page[]).filter(
  (slug) => !paused.includes(slug),
);
export const nav = {
  schedule: "Schedule",
  about: "About",
  journey: "Express",
  discography: "Music",
  series: "Series",
  gallery: "Gallery",
  videos: "Videos",
  letters: "Letters",
};
export const sections: Record<string, string> = {
  home: "home",
  schedule: "next",
  about: "stop1",
  journey: "stop2",
  discography: "stop3",
  series: "shock-me-girls",
  gallery: "stop4",
  videos: "stop5",
  interviews: "stop1",
  letters: "stop6",
  follow: "follow",
  stories: "follow",
  fanprojects: "stop7",
};
export const siteName = "Beside Praew";
// The address it was given first still works, and Vercel may name either of the two.
export const base =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL
    ? "https://beside-praew.vercel.app"
    : "http://localhost:3000");
export const contact = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
// `credit` is the page or photographer, `source` the post the photo came from.
export type Photo = {
  src: string;
  name: string;
  alt: string;
  width: number;
  height: number;
  credit: string;
  source: string;
  date?: string;
  category?: string;
  // Set on photos that work as a cover. `focus` keeps the face in frame on narrow screens,
  // "tall" lays an upright photo on the right.
  // `phone` keeps it to the covers of upright screens.
  cover?: { focus: string; frame?: "tall"; phone?: boolean };
};
// Order of the gallery's filter buttons. The admin page can add others.
export const photoCategories = [
  "จากช่างภาพ",
  "วันเกิด",
  "ภาพโปรโมต",
  "บนเวที",
  "แพรวโพสต์เอง",
  "กิจกรรม",
];
// Promotional photos by BNK48. The source is the page that keeps the full-size file.
const promo = (
  file: string,
  name: string,
  alt: string,
  page: string,
  width: number,
  height: number,
  cover?: Photo["cover"],
): Photo => ({
  src: "/images/praew/" + file + ".webp",
  name,
  alt,
  width,
  height,
  cover,
  category: "ภาพโปรโมต",
  credit: "BNK48 / iAM",
  source: "https://tpop.fandom.com/wiki/File:BNK48_Praew_" + page + ".png",
});
// Praew's birthday fanmeet, from one post by her fanbase.
const birthday = (
  file: string,
  photo: number,
  alt: string,
  width: number,
  height: number,
  cover?: Photo["cover"],
): Photo => ({
  src: "/images/praew/birthday-" + file + ".webp",
  name: "Birthday Fanmeet",
  alt,
  width,
  height,
  cover,
  date: "20 Dec 2026",
  category: "วันเกิด",
  credit: "Beside Praew",
  source:
    "https://x.com/BesidePraewTH/status/2135246781000860033/photo/" + photo,
});
// Wide shots from other days, from posts by her fanbase.
const onStage = (
  file: string,
  name: string,
  alt: string,
  post: string,
  date: string | undefined,
  category = "บนเวที",
  credit = "Beside Praew",
): Photo => ({
  src: "/images/praew/" + file + ".webp",
  name,
  alt,
  width: 2000,
  height: 1333,
  date,
  category,
  credit,
  source: "https://x.com/BesidePraewTH/status/" + post,
});
// Always the first cover, and what shows while the video loads.
export const firstCover = promo(
  "train-window",
  "Kimi to Doko ka e Ikitai",
  "แพรว BNK48 มองออกไปนอกหน้าต่างรถไฟ",
  "Kimi_to_Doko_ka_e_Ikitai_promotional_image_(5)",
  2000,
  2500,
  { focus: "50% 22%", frame: "tall" },
);
// The moving cover, one cut in three sizes in public: phone, laptop, 4K. Visitors keep these files
// for a month, so a new cut needs new file names.
export const coverVideo = {
  small: "/cover-journey-hd.mp4",
  medium: "/cover-journey-2k.mp4",
  large: "/cover-journey-4k.mp4",
  full: "https://www.youtube.com/watch?v=qdBtGpZl_jE",
};
// Photos from the admin page come before these. The home page shows the first eight.
// Photos Praew posted herself, as passed on by her fanbase.
const own = (
  file: string,
  app: string,
  alt: string,
  post: string,
  date: string,
  width: number,
  height: number,
  cover?: Photo["cover"],
): Photo => ({
  src: "/images/praew/" + file + ".webp",
  name: "Praew on " + app,
  alt,
  width,
  height,
  cover,
  date,
  category: "แพรวโพสต์เอง",
  credit: "Praew BNK48",
  source: "https://x.com/BesidePraewTH/status/" + post,
});
// Backstage on the night of the 2026 General Election.
const bouquet = own(
  "own-bouquet",
  "Instagram",
  "แพรวยิ้มข้างช่อกุหลาบสีชมพูหลังงานประกาศผล General Election 2026",
  "2122371396672364770/photo/5",
  "16 Nov 2026",
  2048,
  1536,
  { focus: "50% 30%", frame: "tall" },
);
const beach = promo(
  "beach",
  "Ponytail to Shushu",
  "แพรวผูกผมหางม้าริมทะเล",
  "Ponytail_to_Shushu_promotional_image_(3)",
  2000,
  2500,
  { focus: "50% 22%", frame: "tall" },
);
const blueDebut = promo(
  "blue-debut",
  "Doushitemo Kimi ga Suki da",
  "แพรวในชุดเดบิวต์สีฟ้าเท้าคางมองกล้อง",
  "Doushitemo_Kimi_ga_Suki_da_promotional_image_(4)",
  2000,
  2500,
  { focus: "50% 24%", frame: "tall" },
);
const balloons = promo(
  "balloons",
  "Masaka no Confession",
  "แพรวยิ้มในชุดสูทสีเหลืองท่ามกลางลูกโป่ง",
  "Masaka_no_Confession_promotional_image_(1)",
  1440,
  1031,
  { focus: "50% 20%", frame: "tall" },
);
const electionSmile: Photo = {
  ...onStage(
    "election-smile",
    "General Election 2026",
    "แพรวยิ้มในชุดสีขาวบนเวทีประกาศผล",
    "2123702277223612885/photo/1",
    "14 Nov 2026",
  ),
  width: 1500,
  height: 1074,
  cover: { focus: "50% 20%", frame: "tall" },
};
const journeyLights: Photo = {
  ...onStage(
    "journey-lights",
    "Journey of Dreams",
    "แพรวชี้นิ้วร้องเพลงท่ามกลางแสงไฟสีฟ้า",
    "2123436025628504387/photo/10",
    "14 Nov 2026",
  ),
  width: 1560,
  height: 1117,
  cover: { focus: "50% 20%", frame: "tall" },
};
// A closer crop of the gallery's journey-concert.
const journeyPoint: Photo = {
  ...onStage(
    "journey-point",
    "Journey of Dreams",
    "แพรวชูมือร้องเพลงบนเวที Journey of Dreams",
    "2123436025628504387/photo/1",
    "14 Nov 2026",
  ),
  width: 1560,
  height: 1117,
  cover: { focus: "50% 20%", frame: "tall" },
};
// The covers of wide screens, in order. Upright screens draw from the photos marked `phone`.
export const wideCovers = [
  firstCover,
  blueDebut,
  balloons,
  beach,
  bouquet,
  electionSmile,
  journeyPoint,
  journeyLights,
];
// One photo from each post by the photographers' Facebook pages, newest first.
const english = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
const byPages: Photo[] = pagePhotos.map(
  ({ id, page, date, width, height }) => ({
    src: "/images/pages/" + id + ".webp",
    name: english.format(new Date(date)),
    alt: "แพรว BNK48 ภาพโดย " + page,
    width,
    height,
    date,
    category: "จากช่างภาพ",
    credit: page,
    source: "https://www.facebook.com/photo/?fbid=" + id,
  }),
);
export const photos: Photo[] = [
  promo(
    "sunlight",
    "Sunlight",
    "แพรวยิ้มกลางแสงแดดในชุดนักเรียน",
    "Kimi_to_Doko_ka_e_Ikitai_promotional_image_(1)",
    2000,
    2500,
  ),
  promo(
    "train-smile",
    "Smile by the Window",
    "แพรวเอียงคอยิ้มริมหน้าต่างรถไฟ",
    "Kimi_to_Doko_ka_e_Ikitai_promotional_image_(6)",
    1580,
    2500,
  ),
  birthday("smile", 5, "แพรวยิ้มกว้างหลังเค้กวันเกิดสีชมพู", 1365, 2048),
  firstCover,
  bouquet,
  electionSmile,
  journeyLights,
  onStage(
    "journey-concert",
    "Journey of Dreams",
    "แพรวชูมือกลางเวทีคอนเสิร์ต Journey of Dreams",
    "2123436025628504387/photo/1",
    "14 Nov 2026",
  ),
  beach,
  birthday("laugh", 8, "แพรวหัวเราะข้างช่อดอกไม้และลูกโป่ง", 2000, 1333),
  promo(
    "platform",
    "Platform 5",
    "แพรวสะพายกระเป๋ายืนรอรถไฟริมชานชาลา",
    "Kimi_to_Doko_ka_e_Ikitai_promotional_image_(2)",
    2000,
    1145,
  ),
  birthday("star", 12, "แพรวยิ้มพร้อมช่อดอกไม้สีชมพู", 1365, 2048),
  birthday("bouquet", 1, "แพรวกอดช่อดอกไม้หน้าฉากวันเกิดสีชมพู", 1365, 2048),
  onStage(
    "roadshow-white",
    "Roadshow Mini Concert",
    "แพรวในชุดเดรสลูกไม้สีขาวหน้าไมค์บนเวทีโรดโชว์",
    "2132700235185144171/photo/2",
    "12–13 Dec 2026",
  ),
  blueDebut,
  promo(
    "window-seat",
    "Window Seat",
    "แพรวนั่งริมหน้าต่างรถไฟมองวิวสีเขียว",
    "Kimi_to_Doko_ka_e_Ikitai_promotional_image_(4)",
    2000,
    1215,
  ),
  birthday("cake", 7, "แพรวยิ้มหลังเค้กวันเกิด", 2000, 1333),
  {
    src: "/images/praew/first-step.jpg",
    name: "First Step",
    alt: "แพรวขยิบตาและทำท่าหูกระต่าย",
    source: "https://www.soccersuck.com/boards/topic/2566990",
    credit: "soccersuck.com",
    category: "กิจกรรม",
    width: 2048,
    height: 1365,
  },
  promo(
    "carriage",
    "Somewhere by Train",
    "แพรวเท้าคางที่หน้าต่างรถไฟสีแดงเลือดหมู",
    "Kimi_to_Doko_ka_e_Ikitai_promotional_image_(8)",
    2000,
    2500,
  ),
  onStage(
    "election-stage",
    "General Election 2026",
    "แพรวกล่าวบนเวทีประกาศผลในชุดสีขาว",
    "2122163266449523103/photo/1",
    "14 Nov 2026",
    "บนเวที",
    "THE MOOV / Beside Praew",
  ),
  birthday("party", 2, "แพรวถือช่อดอกไม้กลางฉากงานวันเกิด", 2000, 1333),
  promo(
    "street-food",
    "Kimi ga Iru Dake de",
    "แพรวในชุดสีชมพูกับร้านอาหารริมทาง",
    "Kimi_ga_Iru_Dake_de_(2026_Thai-Japanese_Version)_promotional_image_(3)",
    2000,
    2500,
  ),
  onStage(
    "handshake",
    "Handshake Event",
    "แพรวในชุดสีน้ำเงินขาวยิ้มให้กล้องในงานจับมือ",
    "2116737118668234929/photo/1",
    "Nov 2026",
    "กิจกรรม",
  ),
  birthday("joy", 9, "แพรวถือไมค์พูดคุยอย่างร่าเริง", 2000, 1333),
  promo(
    "war-goddess",
    "War of Goddess",
    "แพรวในเสื้อกีฬาสีดำพาดไม้เบสบอลบนบ่า",
    "Sports_Day_2026_promotional_image",
    2000,
    2500,
  ),
  own(
    "own-stage",
    "iAM48",
    "แพรวถือไมค์และถ้วยรางวัลบนเวทีประกาศผล",
    "2122385045688312053/photo/3",
    "16 Nov 2026",
    1366,
    2048,
    { focus: "50% 10%", frame: "tall", phone: true },
  ),
  own(
    "own-trophy",
    "Instagram",
    "แพรวยิ้มกอดถ้วยรางวัลในชุดสีขาว",
    "2122371396672364770/photo/6",
    "16 Nov 2026",
    1536,
    2048,
    { focus: "60% 20%", frame: "tall", phone: true },
  ),
  own(
    "own-sailor",
    "Instagram",
    "แพรวในชุดเซ็มบัตสึสีน้ำเงินหน้าผนังเงาใบไม้",
    "2106799217440354629/photo/1",
    "4 Oct 2026",
    1536,
    2048,
    { focus: "55% 30%", frame: "tall", phone: true },
  ),
  own(
    "own-garden",
    "Instagram",
    "แพรวเซลฟี่ในสวนสวมหมวกเบเรต์สีน้ำเงิน",
    "2106798943476785496/photo/3",
    "4 Oct 2026",
    1536,
    2048,
    { focus: "50% 0%", frame: "tall", phone: true },
  ),
  own(
    "own-beret",
    "Instagram",
    "แพรวสวมหมวกเบเรต์ผูกโบสีชมพูมองกล้อง",
    "2106613846219895208/photo/1",
    "4 Oct 2026",
    1536,
    2048,
    { focus: "45% 60%", frame: "tall", phone: true },
  ),
  own(
    "own-gloves",
    "iAM48",
    "แพรวหลับตายิ้มเอามือแนบแก้มในถุงมือลูกไม้",
    "2103827474853552501/photo/1",
    "26 Sep 2026",
    1366,
    2048,
    { focus: "50% 10%", frame: "tall", phone: true },
  ),
  own(
    "own-studio",
    "iAM48",
    "แพรวในชุดเดรสสีขาวชมพูในสตูดิโอ",
    "2103827438597972252/photo/1",
    "26 Sep 2026",
    1366,
    2048,
    { focus: "50% 60%", frame: "tall", phone: true },
  ),
  own(
    "own-lace",
    "iAM48",
    "แพรวในชุดลูกไม้สีดำสวมไมค์",
    "2099173990363443530/photo/2",
    "13 Sep 2026",
    1536,
    2048,
    { focus: "45% 0%", frame: "tall", phone: true },
  ),
  ...byPages,
];
export function pageMeta(
  path: string,
  title: string,
  description: string,
  image = "/images/praew/share.jpg",
) {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      images: [image],
      siteName,
      locale: "th_TH",
      type: "website" as const,
    },
    twitter: {
      card: "summary_large_image" as const,
      title,
      description,
      images: [image],
    },
  };
}
