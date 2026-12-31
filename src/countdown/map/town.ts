import type { Home } from "./live";
import { duo } from "./looks";

// Where the animals live along the river.
export type Post = {
  id: string;
  name: string;
  text: string;
  look: string;
  // Width and height of the picture, when there is one.
  photo?: [number, number];
  at: number;
};
export type Someone = {
  id: string;
  name?: string;
  wear?: string;
  mine?: boolean;
  pair?: [string, string];
  post?: Post;
};
// A name is enough to be on the map. Only somebody who wrote something or added a picture has a
// card to open; the others wave when they are tapped.
export const tells = (who: Someone) => !!(who.post?.text || who.post?.photo);
// Praew and Monet walk side by side, from the campfire to the pond and back. They begin at the gate.
export const middle = 1500;
export const stars: Someone & { at: Home } = {
  id: duo,
  pair: ["แพรว", "โมเน่ต์"],
  at: [middle, 716, 400, 12],
};
// Places for a whole crowd to begin with; from there everybody roams the town. However many of them are taken, starting with the first, they are
// spread evenly over the ground. Nobody lives in the pond or right in front of Praew and Monet.
export const most = 600;
const all: Home[] = [];
for (let n = 1; all.length < most; n++) {
  const x = Math.round(36 + ((0.5 + n * 0.7548776662) % 1) * 2928);
  const y = Math.round(616 + ((0.5 + n * 0.569840291) % 1) * 130);
  const wet = Math.hypot((x - 2056) / 108, (y - 704) / 42) < 1;
  const inFront = Math.abs(x - middle) < 96 && y > 676;
  if (!wet && !inFront) all.push([x, y, 34, 8]);
}
// The best places are a little to the left and right of the middle, beside Praew and Monet.
const fromBest = (home: Home) => Math.abs(Math.abs(home[0] - middle) - 105);

// Every other animal belongs to a visitor. The newest get the best places.
export function settle(posts: Someone[]) {
  const places = all
    .slice(0, Math.max(32, posts.length))
    .sort((a, b) => fromBest(a) - fromBest(b));
  return posts
    .slice(0, places.length)
    .map((who, i) => ({ ...who, at: places[i] }));
}
