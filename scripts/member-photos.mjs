// Fetches the portrait of every member in src/content/members.ts from the official websites of
// BNK48 and CGM48: the face, small enough for the planner, and down to the waist for the pictures
// people share of a party. Run it by hand when someone new joins:
//   node scripts/member-photos.mjs          only the ones that are missing
//   node scripts/member-photos.mjs --all    all of them again
// Browsers keep the pictures for a month, so give the folders another name when they change.
import { existsSync, mkdirSync } from "node:fs";
import sharp from "sharp";
import { members } from "../src/content/members.ts";

const folder = "public/images/members/",
  large = "public/images/portraits/";
const all = process.argv.includes("--all");
const get = async (url) => {
  // One request a second is plenty for a page somebody else pays for.
  await new Promise((done) => setTimeout(done, 1000));
  const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw Error(url + " " + res.status);
  return res;
};
// Where each group lists its members, and how a name and its portrait stand in that list.
const sites = {
  BNK48: {
    list: "https://www.bnk48.com/index.php?page=members",
    entry: /url\((data\/Members\/[^)]+)\)[^]*?class="nameMem">([^<]+)</g,
    read: ([, picture, name]) => [name, picture],
  },
  CGM48: {
    list: "https://www.cgm48official.com/",
    entry:
      /href="\/members\/([a-z]+)">(?:(?!href=)[^])*?url\('(https:\/\/img\.bnk48cdn\.net\/[^']+)'\)/g,
    read: ([, name, picture]) => [name, picture],
  },
};
for (const f of [folder, large]) mkdirSync(f, { recursive: true });
for (const [group, names] of Object.entries(members)) {
  const file = (name) => name.toLowerCase() + ".webp";
  const wanted = names.filter(
    (name) => all || [folder, large].some((f) => !existsSync(f + file(name))),
  );
  if (!wanted.length) continue;
  const { list, entry, read } = sites[group];
  const page = await get(list).then((res) => res.text());
  const portraits = new Map(
    [...page.matchAll(entry)].map((found) => {
      const [name, picture] = read(found);
      return [name.trim().toLowerCase(), new URL(picture, list).href];
    }),
  );
  for (const name of wanted)
    try {
      const url = portraits.get(name.toLowerCase());
      if (!url) throw Error("not on " + list);
      const picture = Buffer.from(await get(url).then((r) => r.arrayBuffer()));
      const { width, height } = await sharp(picture).metadata();
      // The face, not the whole upper body.
      const side = Math.round(Math.min(width, height) * 0.8),
        top = Math.round(height * 0.03);
      const cut = (tall) =>
        sharp(picture)
          .extract({
            left: Math.round((width - side) / 2),
            top,
            width: side,
            height: Math.min(tall, height - top),
          })
          .flatten({ background: "#eaf4fb" });
      if (all || !existsSync(folder + file(name)))
        await cut(side)
          .resize(192, 192)
          .webp({ quality: 80 })
          .toFile(folder + file(name));
      await cut(Math.round((side * 4) / 3))
        .resize(480, 640, { position: "top" })
        .webp({ quality: 80 })
        .toFile(large + file(name));
      console.log(group, name, `from ${width}x${height}`);
    } catch (error) {
      process.exitCode = 1;
      console.error(group, name, "FAILED", error.message);
    }
}
