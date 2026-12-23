// Static announcements. Times are local to Thailand. Poster filenames use stable IDs.
export type Station = {
  id: number | string;
  image?: string;
  date: string;
  endDate?: string;
  endTime?: string;
  hours?: string;
  title: string;
  category: string;
  venue: string;
  source?: string;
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
    id: 21,
    source:
      "https://bnk48ota.com/wp-content/uploads/2026/08/CHARITY-FOOTBALL-MATCH-2026.jpeg",
    date: "2026-08-29",
    title: "Special Olympics Thailand",
    category: "Charity",
    venue: "Thunderdome Stadium, Nonthaburi",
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
// A photo of Praew from the day, or posted within days of it, for the windows of the yearly recap.
// Events without one show their poster.
const page = (id: string) => "/images/pages/" + id + ".webp";
const praew = (name: string) => "/images/praew/" + name + ".webp";
export const eventPhotos: Record<string, string> = {
  0: page("1801806691303601"),
  1: page("1460298326090027"),
  2: page("1695286458634721"),
  3: page("1764211995063071"),
  4: page("1779593597161192"),
  5: praew("election-smile"),
  6: praew("journey-point"),
  7: page("1769669151486970"),
  8: page("1765214875265731"),
  9: praew("handshake"),
  11: page("1833273044524276"),
  12: page("1747876070332945"),
  13: page("1667079588307878"),
  14: page("1680091873688747"),
  15: page("1397227879063077"),
  17: page("1636986784464689"),
  21: page("1647207490098883"),
  22: page("1366097288207879"),
  23: page("1242239580606080"),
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
};
