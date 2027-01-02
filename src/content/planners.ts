import type { Planner, PlanRound } from "@/lib/planner";

// Timetables that come with the site. One saved on the admin page for the same event replaces it.
// The next event comes first, as the menu wears the colour of the first one that is not over.

// The way the sheets of Children's Day stand: a list for each day, a line for each row of names,
// and eight rounds of an hour from 11:00.
const hourly = (sheet: string[][]): PlanRound[] =>
  sheet.flatMap((rows, day) =>
    rows[0].split(" ").map((_, i) => ({
      day: ["2027-01-08", "2027-01-09", "2027-01-10"][day],
      start: 11 + i + ":00",
      end: 12 + i + ":00",
      members: rows.map((row) => row.split(" ")[i]),
    })),
  );

export const planners: Planner[] = [
  {
    event: "ota-26961",
    name: "วันเด็ก",
    source: "https://x.com/bnk48official/status/2138247621240369366",
    color: "#7a4491",
    price: 250,
    closes: 15,
    // For all members of BNK48, says the sheet. It names nobody for the thank you sessions.
    shows: [
      {
        name: "CHILDREN'S DAY PERFORMANCE",
        day: "2027-01-08",
        start: "19:30",
        end: "20:30",
      },
    ],
    groups: [
      {
        id: "flight",
        activity: "การบินเบื้องต้น",
        short: "การบิน",
        options: [],
        note: "ใช้ 1 คูปองต่อรอบ ได้จากเซตกระดาษพับเครื่องบิน 250 บาทที่สหกรณ์โรงเรียน (ไม่ใช้ Digital Event Ticket)",
        queue: true,
        rounds: hourly([
          [
            "Patt Jew Grape Pancake Monet Galeya Palmmy Neen",
            "Hoop Niya Janry Proud Fame Blythe Wawa Emmy",
          ],
          [
            "Rose Proud Hoop Khowjow Berry Nall Mail Mint",
            "Blythe Fame Arlee Nammonn Khaimook Sindy Luksorn Mirin",
          ],
          [
            "Mirin Berry Praew Inkcha Mayji Yoghurt Khowjow Emmy",
            "Arlee Saonoi Micha Patt Cartoon Galeya L Marine",
          ],
        ]),
      },
      {
        id: "time",
        activity: "กาลเวลา 101",
        short: "กาลเวลา",
        options: [{ tickets: 1 }],
        rounds: hourly([
          [
            "Neen Khaimook Hoop Cartoon Mirin Palmmy Rose Luksorn",
            "Mail L Blythe Yoghurt Patt Arlee Monet Pancake",
          ],
          [
            "Micha Niya Rose Nall Hoop Fame Grape Wawa",
            "Inkcha Galeya Marine L Saonoi Khowjow Emmy Praew",
          ],
          [
            "Mayji Palmmy Wawa Khowjow Inkcha Mint Yoghurt Proud",
            "Janry Sindy Cartoon Nammonn Praew Berry Jew Mirin",
          ],
        ]),
      },
      {
        id: "physics",
        activity: "ฟิสิกส์ขวดกลิ้ง",
        short: "ฟิสิกส์",
        options: [{ tickets: 1 }],
        rounds: hourly([
          [
            "Monet Proud Mayji Sindy Nall Mail Patt Rose",
            "Khaimook Pancake Praew Marine Micha Neen Niya Hoop",
          ],
          [
            "Sindy Wawa Nammonn Fame Yoghurt Mint Saonoi Mayji",
            "Arlee Micha Emmy Galeya Nall Janry L Inkcha",
          ],
          [
            "Cartoon Khowjow Blythe Mirin Palmmy Grape Niya Mail",
            "Luksorn Galeya Jew Mint Sindy Nammonn Khaimook Berry",
          ],
        ]),
      },
      {
        id: "tea",
        activity: "ชงชา Hachi Cha",
        short: "ชงชา",
        options: [],
        sells: {
          name: "Hachi Cha",
          unit: "แก้ว",
          price: 145,
          like: "Santy Factory",
        },
        queue: true,
        rounds: hourly([
          [
            "Praew Luksorn L Nall Neen Pancake Cartoon Monet",
            "Grape Marine Khaimook Jew Janry L Micha Wawa",
            "Cartoon Mayji Patt Rose Yoghurt Proud Mint Fame",
          ],
          [
            "Proud Blythe Mint Yoghurt Grape Jew Rose Emmy",
            "Niya Marine Saonoi Janry Nammonn Saonoi Nall Berry",
            "Fame Arlee Inkcha Luksorn Mirin Hoop Inkcha Khaimook",
          ],
          [
            "Khowjow Praew L Marine Janry Mail Palmmy Nammonn",
            "Berry Mirin Emmy Saonoi Niya Blythe Sindy Patt",
            "Galeya Grape Arlee Jew Micha Luksorn Mayji Wawa",
          ],
        ]),
      },
      {
        id: "shop",
        activity: "สหกรณ์โรงเรียน",
        short: "สหกรณ์",
        options: [],
        queue: true,
        rounds: hourly([
          [
            "Marine Cartoon Niya Mayji Grape Hoop Galeya Blythe",
            "Pancake Monet Luksorn Monet Rose Praew Neen Arlee",
            "Jew Mail Neen Palmmy Khaimook Fame Nall Sindy",
          ],
          [
            "Saonoi Nall Micha Neen Inkcha Nammonn Wawa Cartoon",
            "Mint Mail Sindy Proud Praew Yoghurt Janry Jew",
            "Emmy Patt Niya Hoop Rose Berry Fame Khowjow",
          ],
          [
            "Wawa Emmy Khaimook Proud Yoghurt Khowjow Galeya Grape",
            "Palmmy Luksorn Mint Berry Blythe Marine Micha Saonoi",
            "L Mayji Janry Arlee Nammonn Patt Mirin Inkcha",
          ],
        ]),
      },
    ],
  },
  {
    event: "25",
    name: "Sign Event",
    source:
      "https://www.facebook.com/bnk48official/posts/pfbid03ayD7zJwTUz7ivkuSndPMMr7fU2fEcBxeyzGLg6aANCuX7dp8TFVt55C1fWtkDdal",
    color: "#506cac",
    closes: 15,
    noPicture: true,
    groups: [
      {
        id: "sign",
        activity: "แจกลายเซ็น",
        options: [],
        queue: true,
        tone: 3,
        rounds: [
          {
            day: "2027-02-06",
            start: "11:00",
            end: "12:00",
            lane: 5,
            members: ["Praew"],
          },
          {
            day: "2027-02-07",
            start: "18:00",
            end: "19:00",
            lane: 4,
            members: ["Praew"],
          },
        ],
      },
    ],
  },
];
