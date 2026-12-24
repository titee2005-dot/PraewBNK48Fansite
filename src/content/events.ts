// Static announcements. Times are local to Thailand. Poster filenames use stable IDs.
export type Station = {
  id: number | string;
  image?: string;
  date: string;
  endDate?: string;
  // The days themselves when they do not follow one another, all in the month of `date`.
  days?: string;
  endTime?: string;
  hours?: string;
  title: string;
  category: string;
  venue: string;
  source?: string;
  // Promotion on air or for the press. Only listed in the schedule.
  promo?: boolean;
};
// Corrections for announcements read by /api/praew, keyed by the bnk48ota.com event slug.
// The index lists one day only. Remove an entry once its event has passed.
export const overrides: Record<string, Partial<Station>> = {
  "bnk48-childrens-day-event-2027": {
    title: "BNK48 Children’s Day",
    endDate: "2027-01-10",
  },
};
// Nobody can be at these in person: a tour of the press and the weeks of voting.
export const cannotVisit = new Set<Station["id"]>([16, 18]);
export const events: Station[] = [
  {
    id: 25,
    source: "https://48thdb.com/posters/ge6-memories-book.jpg",
    date: "2027-02-06",
    endDate: "2027-02-07",
    title: "Memories Book Sign Event",
    category: "Signing",
    venue: "Paradise Park · ชั้น 2",
  },
  {
    id: 24,
    date: "2026-12-25",
    endDate: "2026-12-27",
    endTime: "21:00",
    hours: "10:30 – 21:00 น.",
    title: "Santy Factory",
    category: "Festival",
    venue: "MCC Hall · เดอะมอลล์ บางกะปิ",
    source:
      "https://www.facebook.com/bnk48official/posts/pfbid027Tpa6i91sGdUZDYf46sFKARebGZR3T3L56udb4CPKQwJ1hGyy8JTrHXbyEAjs5uGl",
  },
  {
    id: 0,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/12/Birthday-Fanmeet-20-12-13.jpeg",
    date: "2026-12-20",
    title: "Praew & Wawa Birthday Fanmeet",
    category: "Fanmeet",
    venue: "The Bazaar hotel Bangkok",
  },
  {
    id: 53,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/12/Birthday-Fanmeet-20-12-17.jpeg",
    date: "2026-12-20",
    title: "Luksorn & Mail Birthday Fanmeet",
    category: "Fanmeet",
    venue: "The Bazaar hotel Bangkok",
  },
  {
    id: 1,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/12/roadshow-12-12-69.jpeg",
    date: "2026-12-12",
    endDate: "2026-12-13",
    title: "อยากจะไปกับเธอ · MBK",
    category: "Roadshow",
    venue: "MBK Center (Bangkok)",
  },
  {
    id: 2,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/11/roadshow-28-11-2026.jpeg",
    date: "2026-11-29",
    title: "อยากจะไปกับเธอ · ราชดำริ",
    category: "Roadshow",
    venue: "Big C Rajdamri (Bangkok)",
  },
  {
    id: 58,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/11/pr-25-11-2026.jpeg",
    date: "2026-11-25",
    title: "Shock Me Girls 2 · Press Tour",
    category: "Press",
    venue: "สื่อมวลชน",
    promo: true,
  },
  {
    id: 3,
    date: "2026-11-20",
    title: "Shock Me Girls · Semester 2",
    category: "Screening",
    venue: "Major Cineplex Sukhumvit (Ekkamai)",
    source:
      "https://x.com/shockmegirls/status/2114673997015318668?a=6THBDu8AdEWuDMCeHQ0&s=20",
  },
  {
    id: 4,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/11/Heart-to-Heart-2026.jpeg",
    date: "2026-11-15",
    title: "Heart to Heart",
    category: "Fanmeet",
    venue: "MCC Hall, The Mall Lifestore Bangkapi (Bangkok)",
  },
  {
    id: 5,
    source:
      "https://www.facebook.com/bnk48official/posts/pfbid0uC44EfsLVGjKU9aLVtniCvTVfLgdg9wdmS8gdUUSkr4mvVe5B8fNiBdJN4rQaXyWl",
    date: "2026-11-14",
    title: "General Election · Final Results",
    category: "Election",
    venue: "MCC Hall, The Mall Lifestore Bangkapi",
  },
  {
    id: 6,
    source:
      "https://www.facebook.com/bnk48official/posts/pfbid02xQanbc4EiK34tyLSMkG5a8D2kDJ5wcJsJoe3Rqcrq9Djqx1DgdHCavq5NAioHn8Bl",
    date: "2026-11-14",
    title: "Journey of Dreams",
    category: "Concert",
    venue: "MCC Hall, The Mall Lifestore Bangkapi",
  },
  {
    id: 7,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/10/คอนเสิร์ตการกุศลรอบพิเศษ-พลังน้ำใจไทย-รวมน้ำใจปีที่-16.jpeg",
    date: "2026-11-08",
    title: "Sustainability Expo 2026",
    category: "Stage",
    venue: "Queen Sirikit National Convention Center, Bangkok",
  },
  {
    id: 8,
    source: "https://bnk48ota.com/wp-content/uploads/2026/11/event-4-11-69.jpg",
    date: "2026-11-04",
    title: "เปิดตัว AnotherDot!",
    category: "Press",
    venue: "SCBX NEXT TECH, Siam Paragon",
  },
  {
    id: 9,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/10/handshake-event-sp2026.jpeg",
    date: "2026-10-31",
    endDate: "2026-11-01",
    title: "อยากจะไปกับเธอ · Handshake",
    category: "Handshake",
    venue: "MCC Hall, The Mall Lifestore Ngamwongwan (Nonthaburi)",
  },
  {
    id: 10,
    source:
      "https://www.facebook.com/bnk48official/posts/pfbid02E7dX5wyxpuDenbiN8rrcohSbJZEzpJzRoYTecoRTbdaRX7uaHKhGuyBuYcQN8WbPl",
    date: "2026-10-30",
    title: "Busking & Random Play Dance",
    category: "Stage",
    venue: "The Street Ratchada, Bangkok",
  },
  {
    id: 11,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/10/MBK-CENTER-THE-HAUNTED-GRAVEYARD-27.jpg",
    date: "2026-10-27",
    title: "The Haunted Graveyard · Praew",
    category: "Special",
    venue: "Avenue A, G Floor, MBK Center",
  },
  {
    id: 12,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/10/event-20-10-2026.jpeg",
    date: "2026-10-20",
    title: "The Haunted Graveyard · Halloween",
    category: "Special",
    venue: "บริเวณชั้น 7 Zone A, MBK Center",
  },
  {
    id: 13,
    date: "2026-10-17",
    endDate: "2026-10-18",
    title: "อยากจะไปกับเธอ · พระราม 3",
    category: "Roadshow",
    venue: "Terminal21 Rama 3, Bangkok",
    source: "https://www.facebook.com/share/p/19nQZw5Lzz/",
  },
  {
    id: 14,
    date: "2026-10-13",
    title: "อยากจะคุยกับเธอ · Live Talk",
    category: "Special",
    venue: "The Mall Lifestore Bangkapi",
    source: "https://www.facebook.com/share/p/19ZDoMs8KP/",
  },
  {
    id: 15,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/10/Kimi-to-Doko-ka-e-Ikitai-–-อยากจะไปกับเธอ-Roadshow-10-10-69.jpeg",
    date: "2026-10-10",
    endDate: "2026-10-11",
    title: "อยากจะไปกับเธอ · Union Mall",
    category: "Roadshow",
    venue: "Union Mall, Bangkok",
  },
  {
    id: 16,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/10/popcycle-live-8-10-2026.jpeg",
    date: "2026-10-08",
    endDate: "2026-10-09",
    title: "อยากจะไปกับเธอ · Press Tour",
    category: "Press",
    venue: "สื่อมวลชน",
  },
  {
    id: 17,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/09/fan-festival2026.jpeg",
    date: "2026-10-03",
    endDate: "2026-10-04",
    title: "Fan Festival 2026",
    category: "Festival",
    venue: "MCC Hall, The Mall Lifestore Bangkapi",
  },
  {
    id: 18,
    date: "2026-10-01",
    endDate: "2026-11-12",
    title: "Senbatsu General Election 2026",
    category: "Election",
    venue: "BNK48 & CGM48",
  },
  {
    id: 19,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/09/Nineentertain-24th.jpeg",
    date: "2026-09-30",
    title: "Nineentertain Charity Concert",
    category: "Concert",
    venue: "Parc Paragon, Siam Paragon",
  },
  {
    id: 20,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/09/Birthday-Fanmeet-13-9-69-13.jpeg",
    date: "2026-09-13",
    title: "Emmy Birthday Fanmeet",
    category: "Fanmeet",
    venue: "The Bazaar hotel Bangkok",
  },
  {
    id: 52,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/09/roadshow-5-9-69.jpeg",
    date: "2026-09-05",
    endDate: "2026-09-06",
    title: "Ponytail to Shushu · งามวงศ์วาน",
    category: "Roadshow",
    venue: "Pre-Function MCC Hall ชั้น 4, The Mall Lifestore Ngamwongwan",
  },
  {
    id: 21,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/08/CHARITY-FOOTBALL-MATCH-2026.jpeg",
    date: "2026-08-29",
    title: "Special Olympics Thailand",
    category: "Charity",
    venue: "Thunderdome Stadium, Nonthaburi",
  },
  {
    id: 51,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/08/nippon-haku-2026.jpg",
    date: "2026-08-28",
    endDate: "2026-08-30",
    days: "28 และ 30",
    title: "NIPPON HAKU BANGKOK 2026",
    category: "Festival",
    venue: "Queen Sirikit National Convention Center ฮอลล์ 5–6",
  },
  {
    id: 50,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/08/event-11-8-69.jpeg",
    date: "2026-08-11",
    title: "Special Olympics Thailand · แถลงข่าว",
    category: "Press",
    venue: "สมาคมธรรมศาสตร์ในพระบรมราชูปถัมภ์",
  },
  {
    id: 49,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/08/BNK48-Original-Stage-8-8-69.jpeg",
    date: "2026-08-08",
    endDate: "2026-08-16",
    days: "8–9 และ 15–16",
    title: "WHISPER ROAR · Season 2",
    category: "Theater",
    venue: "The Bazaar hotel Bangkok",
  },
  {
    id: 48,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/06/Bon-Odori-2026.jpeg",
    date: "2026-07-24",
    endDate: "2026-07-26",
    title: "Bon Odori 2026",
    category: "Festival",
    venue: "Island Hall, Fashion Island",
  },
  {
    id: 47,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/07/Busking-19-7-69-1.jpeg",
    date: "2026-07-19",
    title: "Busking & Random Play Dance · The Promenade",
    category: "Stage",
    venue: "ลานน้ำพุ ชั้น 1, The Promenade",
  },
  {
    id: 46,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/07/MEGA-SHOW-Bangkok-2026.jpg",
    date: "2026-07-15",
    endDate: "2026-07-16",
    title: "MEGA SHOW Bangkok 2026",
    category: "Stage",
    venue: "Queen Sirikit National Convention Center ฮอลล์ 7",
  },
  {
    id: 45,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/06/PopCycle-Shows.jpeg",
    date: "2026-06-28",
    title: "POPCYCLE SHOWS · The Canvas of T-Pop Sound",
    category: "Stage",
    venue: "หอศิลปวัฒนธรรมแห่งกรุงเทพมหานคร (BACC)",
  },
  {
    id: 57,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/06/t-pop-stage-18-6-69.jpeg",
    date: "2026-06-18",
    title: "T-POP Stage · Ponytail to Shushu",
    category: "Press",
    venue: "รายการโทรทัศน์",
    promo: true,
  },
  {
    id: 44,
    source: "https://bnk48ota.com/wp-content/uploads/2026/06/2-shot-2026.jpg",
    date: "2026-06-13",
    endDate: "2026-06-14",
    title: "Ponytail to Shushu · 2-Shot",
    category: "Fanmeet",
    venue: "MCC Hall, The Mall Lifestore Ngamwongwan (Nonthaburi)",
  },
  {
    id: 43,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/06/roadshow-6-6-69.jpeg",
    date: "2026-06-06",
    endDate: "2026-06-07",
    title: "Ponytail to Shushu · มหาชัย",
    category: "Roadshow",
    venue: "ลานกิจกรรม ชั้น 1, Central Mahachai",
  },
  {
    id: 42,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/06/6thfanmeet-1-6-69.jpg",
    date: "2026-06-01",
    title: "BNK48 6th Generation Fanmeet",
    category: "Fanmeet",
    venue: "MCC Hall, The Mall Lifestore Bangkae",
  },
  {
    id: 41,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/04/on-cloud-9-festival.jpg",
    date: "2026-05-30",
    endDate: "2026-06-01",
    title: "On Cloud 9 Festival · 9th Anniversary",
    category: "Festival",
    venue: "MCC Hall, The Mall Lifestore Bangkae",
  },
  {
    id: 40,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/05/event-27-5-2026.jpeg",
    date: "2026-05-27",
    title: "คมชัดลึก อวอร์ด ครั้งที่ 22",
    category: "Awards",
    venue: "ICONSIAM Hall ชั้น 7, ICONSIAM",
  },
  {
    id: 39,
    source: "https://bnk48ota.com/wp-content/uploads/2026/04/LOCKER-BOX1.jpg",
    date: "2026-05-16",
    title: "Shock Me Girls · Locker Box!",
    category: "Fanmeet",
    venue: "Paradise Park",
  },
  {
    id: 38,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/05/thai-japan-9-5-2026.jpg",
    date: "2026-05-09",
    endDate: "2026-05-10",
    title: "Thai Festival Tokyo 2026",
    category: "Festival",
    venue: "Yoyogi Park, Tokyo",
  },
  {
    id: 37,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/04/roadshow-2-5-69.jpg",
    date: "2026-05-02",
    endDate: "2026-05-03",
    title: "Masaka no Confession · Union Mall",
    category: "Roadshow",
    venue: "Union Co-Event Space ชั้น 4, Union Mall",
  },
  {
    id: 56,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/04/T-POP-Stage-23-4-69.jpg",
    date: "2026-04-23",
    title: "T-POP Stage · แค่เพียงมีเธอ",
    category: "Press",
    venue: "รายการโทรทัศน์",
    promo: true,
  },
  {
    id: 36,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/03/THAI-LIZM-2026.jpg",
    date: "2026-04-13",
    title: "THAI LIZM 2026",
    category: "Festival",
    venue: "Outdoor Square, centralwOrld",
  },
  {
    id: 35,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/03/shock-me-girl-5-4-69.jpg",
    date: "2026-04-05",
    title: "Shock Me Girls · Our Final Moment Together",
    category: "Screening",
    venue: "Major Cineplex Ratchayothin",
  },
  {
    id: 55,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/04/pr-3-4-69-cat-radio.jpg",
    date: "2026-04-03",
    endDate: "2026-04-04",
    title: "แค่เพียงมีเธอ · Press Tour",
    category: "Press",
    venue: "สื่อมวลชน",
    promo: true,
  },
  {
    id: 34,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/03/BNK48-CGM48-Siam-Nippon-Summer-Fest-2026.jpg",
    date: "2026-03-27",
    endDate: "2026-03-29",
    days: "27 และ 29",
    title: "Siam-Nippon Summer Fest 2026",
    category: "Festival",
    venue: "JJ Hall, JJ Mall",
  },
  {
    id: 33,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/03/BNK48-Trainee-Stage-14-3-69.jpg",
    date: "2026-03-14",
    endDate: "2026-03-15",
    title: "Shinjitsu wa Yume no Naka ni… · Trainee Stage",
    category: "Theater",
    venue: "The Bazaar hotel Bangkok",
  },
  {
    id: 32,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/02/the-guitar-mag-award-2026.jpg",
    date: "2026-03-10",
    title: "The Guitar Mag Awards 2026",
    category: "Awards",
    venue: "One Bangkok Forum",
  },
  {
    id: 31,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/02/งานแถลงข่าวเปิดตัวซีรีส์-Shock-Me-Girls.jpg",
    date: "2026-02-24",
    title: "Shock Me Girls · Press Conference",
    category: "Press",
    venue: "Infinicity Hall ชั้น 5, Siam Paragon",
  },
  {
    id: 54,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/02/pr-Shock-Me-Girls.jpg",
    date: "2026-02-17",
    endDate: "2026-02-19",
    title: "Shock Me Girls · Press Tour",
    category: "Press",
    venue: "สื่อมวลชน",
    promo: true,
  },
  {
    id: 30,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/02/BNK48-CGM48-Sports-Day-2026.jpg",
    date: "2026-02-15",
    title: "Sports Day · War of Goddess",
    category: "Special",
    venue: "Island Hall ชั้น 3, Fashion Island",
  },
  {
    id: 29,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/02/event-hachi-cha.jpg",
    date: "2026-02-07",
    endDate: "2026-02-08",
    title: "Japan Expo Thailand 2026",
    category: "Festival",
    venue: "centralwOrld, Bangkok",
  },
  {
    id: 28,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/01/roadshow-17-1-2026.jpg",
    date: "2026-01-17",
    endDate: "2026-01-18",
    title: "Masaka no Confession · Paradise Park",
    category: "Roadshow",
    venue: "Royal Park Plaza ชั้น 1, Paradise Park",
  },
  {
    id: 27,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/01/event-10-1-2025.jpg",
    date: "2026-01-10",
    endDate: "2026-01-11",
    title: "Sports Day · Guardians of Goddess",
    category: "Special",
    venue: "Avenue A, G Floor, MBK Center",
  },
  {
    id: 26,
    source: "https://bnk48ota.com/wp-content/uploads/2025/12/NEXTENSION.jpg",
    date: "2026-01-09",
    title: "(N)EXTENSION",
    category: "Screening",
    venue: "Major Cineplex Sukhumvit (Ekkamai)",
  },
  {
    id: 22,
    date: "2025-08-23",
    title: "Chapter: Next",
    category: "Concert",
    venue: "MCC Hall The Mall Lifestore Bangkapi",
  },
  {
    id: 23,
    date: "2025-05-21",
    endDate: "2025-06-02",
    title: "48EXPO · 8th Anniversary",
    category: "Festival",
    venue: "MCC Hall, The Mall Lifestore Bangkapi",
  },
];
// A photo of Praew from the event, for the passport book and the yearly recap.
// Events without one show their poster.
const page = (id: string) => "/images/pages/" + id + ".webp";
const praew = (name: string) => "/images/praew/" + name + ".webp";
export const eventPhotos: Record<string, string> = {
  0: page("1801806691303601"),
  1: page("1460298326090027"),
  2: page("1695286458634721"),
  3: praew("orientation-day"),
  4: page("1779593597161192"),
  5: praew("election-smile"),
  6: praew("journey-point"),
  7: page("1769669151486970"),
  8: page("1765214875265731"),
  9: praew("handshake"),
  11: page("1808067451322326"),
  12: page("1669779188037918"),
  13: page("1671750474507456"),
  14: page("1680091873688747"),
  15: page("1676796067351661"),
  17: page("1615982263492865"),
  21: page("122146465527056769"),
  22: page("1366097288207879"),
  23: page("1242239580606080"),
  27: page("905742169065076"),
  28: page("1490798759071064"),
  29: page("1507465584071048"),
  31: page("1503651571126111"),
  32: page("1550197203141099"),
  34: page("1243886257731236"),
  36: page("1571090154678205"),
  37: page("1507314180765284"),
  38: page("994367946463090"),
  39: page("1600444108409476"),
  40: page("1608547704265783"),
  41: page("1514907830266976"),
  43: page("1604291607727166"),
  44: page("1580338750117432"),
  45: page("122138939493056769"),
  46: page("1638882517601408"),
  47: page("1332369642216230"),
  48: page("1333763248744961"),
  50: page("1678690973918122"),
  51: page("122145109101056769"),
  52: page("1753479983447740"),
};
// The photo inside the stamp, where the one of the event has too many faces for it.
export const stampPhotos: Record<string, string> = {
  3: praew("mintra-poster"),
};
// What fits on a small stamp. Other events use the last part of their title.
export const shortNames: Record<string, string> = {
  0: "Praew & Wawa",
  3: "Shock Me Girls",
  5: "GE Final",
  7: "SX 2026",
  10: "Busking",
  11: "Haunted",
  12: "Halloween",
  17: "Fan Festival",
  18: "GE 2026",
  19: "Charity Concert",
  20: "Emmy Birthday",
  21: "Special Olympics",
  23: "48EXPO",
  27: "Guardians",
  28: "Paradise Park",
  29: "Japan Expo",
  30: "War of Goddess",
  31: "SMG Press",
  32: "Guitar Mag",
  34: "Siam-Nippon",
  35: "Final Moment",
  38: "Thai Fest Tokyo",
  40: "คมชัดลึก",
  41: "On Cloud 9",
  42: "6th Gen Fanmeet",
  45: "POPCYCLE",
  46: "MEGA SHOW",
  47: "The Promenade",
  48: "Bon Odori",
  49: "WHISPER ROAR",
  50: "SO แถลงข่าว",
  51: "Nippon Haku",
  53: "Luksorn & Mail",
};
