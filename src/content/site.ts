export const pages = {
  about: ["Meet Praew", "รู้จักแพรว BNK48"],
  journey: ["Station Timeline", "บันทึกการเดินทางของแพรว"],
  discography: ["Discography", "ผลงานเพลงของแพรว"],
  gallery: ["Captured Memories", "อัลบั้มภาพและบันทึกการเดินทาง"],
  videos: ["Video Archive", "คลังวิดีโอจากช่องทางทางการ"],
  schedule: ["Schedule", "ตารางกิจกรรมของแพรว"],
  fanprojects: ["Fan Projects", "กิจกรรมจากแฟนคลับ"],
  special: ["Travel Desk", "ของที่ระลึกและบันทึกการเดินทาง"],
  birthday: ["Happy Birthday, Praew.", "ฉลองวันเกิดแพรว"],
  guestbook: ["Postcards to Praew", "เขียนโปสการ์ดถึงแพรว"],
  passport: ["My Passport", "สะสมตราประทับในสมุดเดินทาง"],
  ticket: ["Journey Ticket", "ออกแบบตั๋วเดินทางของคุณ"],
  privacy: ["Privacy & Credits", "ความเป็นส่วนตัวและเครดิต"],
};
export type Page = keyof typeof pages;
export const nav = {
  home: "Home",
  schedule: "Schedule",
  about: "About",
  journey: "Express",
  discography: "Music",
  gallery: "Gallery",
  videos: "Videos",
};
export const sections: Record<string, string> = {
  home: "home",
  schedule: "next",
  about: "stop1",
  journey: "stop2",
  discography: "stop3",
  gallery: "stop4",
  videos: "stop5",
  follow: "follow",
  fanprojects: "stop7",
};
export const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
export const contact = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
export const scenes = [
  {
    src: "/coast.webp",
    name: "Coastal Express",
    alt: "รถไฟสีฟ้าครีมเลียบชายฝั่งท่ามกลางดอกคอสมอส",
    width: 1672,
    height: 941,
  },
  {
    src: "/flowers.webp",
    name: "Summer Bloom",
    alt: "ดอกคอสมอสริมทางรถไฟ",
    width: 1536,
    height: 1024,
  },
  {
    src: "/sunset.webp",
    name: "Last Light",
    alt: "รถไฟข้ามสะพานยามอาทิตย์ตก",
    width: 1672,
    height: 941,
  },
  {
    src: "/window.webp",
    name: "Window Seat",
    alt: "สมุดบันทึกข้างหน้าต่างรถไฟ",
    width: 1024,
    height: 1536,
  },
];
export type Photo = (typeof scenes)[number] & {
  credit?: string;
  date?: string;
  source?: string;
};
export type Album = {
  slug: string;
  title: string;
  category: string;
  date?: string;
  credit: string;
  photos: Photo[];
};
export const license = "https://creativecommons.org/licenses/by-sa/4.0/";
export const photographer = "Chanokchon";
export const portraits = [
  {
    src: "/images/praew/roadshow.jpg",
    name: "Kimi to Doko ka e Ikitai",
    alt: "แพรว BNK48 ในชุดสีน้ำเงินขาวบนเวทีโรดโชว์ อยากจะไปกับเธอ ที่เทอร์มินอล 21 พระราม 3",
    date: "17 Oct 2026",
    width: 1920,
    height: 2560,
    source:
      "https://commons.wikimedia.org/wiki/File:Praew_BNK48_@BNK48,_CGM48_Kimi_to_Doko_ka_e_Ikitai_Roadshow_17-10-2026.jpg",
  },
  {
    src: "/images/praew/debut.jpg",
    name: "6th Generation Debut Stage",
    alt: "แพรว BNK48 ยิ้มบนเวทีเดบิวต์รุ่นที่ 6 ที่เอ็มบีเค เซ็นเตอร์",
    date: "11 Oct 2025",
    width: 1200,
    height: 1600,
    source:
      "https://commons.wikimedia.org/wiki/File:Praew_BNK48_@BNK48_6th_Generation_Debut_Stage_11-10-2025.jpg",
  },
];
export const albums: Album[] = [
  {
    slug: "summer-line",
    title: "Praew on Stage",
    category: "Debut & Roadshow",
    credit: photographer + " · CC BY-SA 4.0",
    photos: portraits,
  },
];

export const coverPhotos=[
{src:"/images/praew/festival.jpg",alt:"แพรวในชุดสีฟ้าเหลืองกับบรรยากาศงานเทศกาล",source:"https://ameblo.jp/bnkcgm555/entry-12960611936.html"},
{src:"/images/praew/first-step.jpg",alt:"แพรวขยิบตาและทำท่าหูกระต่าย",source:"https://www.soccersuck.com/boards/topic/2566990"},
{src:"/images/praew/kimi.png",alt:"แพรว BNK48 ในชุดสีน้ำเงินและหมวกเบเรต์",source:"https://www.bnk48.com/index.php?memberId=126&page=listMembers"},
];