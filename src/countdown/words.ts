// Messages go up without anybody reading them first, so a few things are stopped right away:
// rude words, addresses and phone numbers, and the usual advertisements.
const rude = [
  "ควย",
  "เย็ด",
  "หี(?![บ่้๊๋])",
  "แตด",
  "เหี้ย",
  "สัส",
  "ไอ้?สัตว์",
  "อี(ดอก|สัตว์|ตัว)",
  "เงี่ยน",
  "ชักว่าว",
  "น้ำแตก",
  "(พ่อ|แม่)(มึง|ง)",
  "ส้นตีน",
  "f+u+c+k+",
  "b+i+t+c+h+",
  "pussy",
  "cunt",
  "nigg(a|er)",
  "porn",
];
const spam = [
  "บาคาร่า",
  "สล็อต",
  "แทงบอล",
  "หวยออนไลน์",
  "เครดิตฟรี",
  "เงินกู้",
  "แอดไลน์",
];
const wrong = new RegExp([...rude, ...spam].join("|"), "i");
const address =
  /https?:|www\.|[a-z0-9-]+\.(com|net|org|io|me|ly|co|cc|gg|tv|th|xyz|top|vip|bet|info|shop|link|app)(?![a-z])/i;
const phone = /(\+66|0)[\s.-]*[2-9]([\s.-]*\d){7,8}/;

// Null when there is nothing wrong with it.
export function problemWith(text: string, where = "แผนที่") {
  if (address.test(text) || phone.test(text))
    return "ใส่ลิงก์หรือเบอร์โทรไม่ได้นะ ลองเอาออกแล้วส่งอีกครั้ง";
  // Written with gaps or dots in between, it is still the same word.
  const joined = text.replace(/[^\p{L}\p{M}\p{N}]/gu, "");
  return wrong.test(text) || wrong.test(joined)
    ? `มีบางคำที่ขึ้น${where}ไม่ได้ ลองแก้แล้วส่งอีกครั้ง`
    : null;
}
