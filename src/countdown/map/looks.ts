import type { Sheet } from "./live";
import sheets from "./sheets.json";

// Every animal, colour and costume that can be chosen. A look is written "alpaca-pink-idol".
type Coat = { id: string; name: string; from: string; to: string };
const coat = (id: string, name: string, from: string, to: string): Coat => ({
  id,
  name,
  from,
  to,
});
export const kinds = [
  {
    id: "alpaca",
    name: "อัลปาก้า",
    coats: [
      coat("cream", "ครีม", "#f8e6c8", "#edd2ab"),
      coat("white", "ขาว", "#ffffff", "#dbe1f4"),
      coat("caramel", "น้ำตาลทอง", "#ecb972", "#c6833f"),
      coat("pink", "ชมพู", "#ffd0da", "#ec9db9"),
      coat("lilac", "ม่วงอ่อน", "#e1d5fa", "#b49fe0"),
      coat("night", "น้ำเงินคืนฟ้า", "#7a86b4", "#495182"),
    ],
  },
  {
    id: "dog",
    name: "หมา",
    coats: [
      coat("dw", "ครีม", "#fffdf7", "#e2d0c0"),
      coat("dc", "น้ำตาลทอง", "#fad59b", "#cf8d4a"),
      coat("dn", "น้ำตาลเข้ม", "#a06f54", "#5e382c"),
      coat("dg", "เทา", "#bdc2d8", "#74789a"),
      coat("dk", "ดำ", "#676284", "#332f4a"),
      coat("dy", "ขาว", "#ffffff", "#d2daef"),
    ],
  },
  {
    id: "cat",
    name: "แมว",
    coats: [
      coat("orange", "ส้ม", "#f7b45e", "#d9762f"),
      coat("calico", "สามสี", "#fff4e6", "#e08a3c"),
      coat("siam", "วิเชียรมาศ", "#f0e2c8", "#5b4038"),
      coat("black", "ดำ", "#4b4766", "#221f33"),
      coat("fold", "เทา", "#b7bccf", "#7b809b"),
      coat("white", "ขาว", "#ffffff", "#dfe2f2"),
    ],
  },
  {
    id: "rabbit",
    name: "กระต่าย",
    coats: [
      coat("white", "ขาว", "#ffffff", "#e3e0f0"),
      coat("brown", "น้ำตาล", "#c79a6c", "#8d6240"),
      coat("lop", "หูตก", "#f4dfc0", "#cf9f6d"),
      coat("grey", "เทา", "#b9bdd0", "#7d829c"),
      coat("dutch", "ดำขาว", "#ffffff", "#2d2a40"),
    ],
  },
  {
    id: "penguin",
    name: "เพนกวิน",
    coats: [
      coat("emperor", "จักรพรรดิ", "#2f3a68", "#ffd45e"),
      coat("chick", "ลูกเพนกวิน", "#cfd4e2", "#8d93ab"),
      coat("gentoo", "เจนทู", "#2f3a68", "#ff8a3d"),
      coat("chin", "ชินสแตรป", "#ffffff", "#2f3a68"),
      coat("rock", "คิ้วทอง", "#2f3a68", "#ffe98a"),
      coat("blue", "ตัวเล็กสีฟ้า", "#9fcdf2", "#4f86c6"),
    ],
  },
];
export const wears = [
  { id: "none", name: "ไม่ใส่ชุด" },
  { id: "bow", name: "โบว์" },
  { id: "idol", name: "ชุดขึ้นเวที" },
  { id: "xmas", name: "ชุดคริสต์มาส" },
  { id: "thai", name: "ชุดไทย" },
  { id: "yukata", name: "ชุดยูกาตะ" },
  { id: "witch", name: "ชุดแม่มด" },
  { id: "rain", name: "ชุดกันฝน" },
  { id: "bee", name: "ชุดผึ้ง" },
  { id: "berry", name: "ชุดสตรอว์เบอร์รี" },
];
export const isLook = (look: string) => {
  const [kind, color, wear, more] = look.split("-");
  return (
    more === undefined &&
    wears.some((w) => w.id === wear) &&
    !!kinds.find((k) => k.id === kind)?.coats.some((c) => c.id === color)
  );
};
export const wearOf = (look: string) => look.split("-")[2];

// The pictures. A changed picture needs a new folder name, because browsers keep them for a month.
const art = "/images/countdown2026/";
// The layers that grew with the town have new names, because phones keep pictures for a month.
const wide = /^(front|hem)$/;
export const mapArt = (name: string, kind: string) =>
  `${art}w/${name}${wide.test(name) ? 2 : ""}_${kind}.webp`;
export const sheetUrl = (look: string) => `${art}c/${look}.webp`;
export const facesUrl = art + "p/kinds.webp";
export const pickUrl = (kind: string, color: string) =>
  `${art}p/${kind}-${color}.webp`;

// Praew and Monet share one sheet. Nobody else can choose it. A second one holds their gestures.
export const duo = "duo4";
const kindOf = (look: string) => (look === duo ? "duo" : look.split("-")[0]);
const an = sheets.an as unknown as Record<string, Sheet["an"]>;
const step = sheets.step as Record<string, number>;
const rows = sheets.rows as unknown as Record<string, number[]>;
const more = sheets.more as unknown as Record<string, Sheet["more"]>;
const solo = sheets.solo as unknown as Record<string, Sheet["solo"]>;
export function sheetOf(look: string): Sheet {
  const sp = kindOf(look);
  const [w, h, x, y, top] = rows[look];
  return {
    w,
    h,
    x,
    y,
    top,
    sp,
    s: step[sp],
    c: Math.floor(1536 / w),
    an: an[sp],
    more: more[look],
    solo: solo[look],
  };
}

// The small sheets for choosing: one row for each costume, eight steps of a walk and one look at you.
type Cell = { w: number; h: number; x: number; y: number; n: number };
export const cells = sheets.pick as unknown as Record<string, Cell>;
export function dressed(kind: string, color: string, wear: number) {
  const { w, h, x, y, n } = cells[kind];
  const first = wear * n;
  const front: [number, number] = [first + 8, 1];
  return {
    url: pickUrl(kind, color),
    w,
    h,
    x,
    y,
    c: n,
    sp: kind,
    s: step[kind],
    top: 0,
    an: { walk: [first, 8] as [number, number], front },
  };
}
