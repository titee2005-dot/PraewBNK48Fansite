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
// Praew and Monet walk side by side around the gate. They are always there.
export const stars: Someone & { at: Home } = {
  id: duo,
  pair: ["แพรว", "โมเน่ต์"],
  at: [750, 712, 98, 13],
};
export const homes: Home[] = Array.from({ length: 32 }, (_, n) => [
  Math.round(56 + n * 44.8),
  [704, 646, 728, 676][n % 4],
  44,
  9,
]);
// The best places are a little to the left and right of the middle, beside Praew and Monet.
export const fromBest = (home: Home, middle: number) =>
  Math.abs(Math.abs(home[0] - middle) - 105);

// Every other animal belongs to a visitor. The newest get the best places.
export function settle(posts: Someone[]) {
  const places = [...homes].sort(
    (a, b) => fromBest(a, stars.at[0]) - fromBest(b, stars.at[0]),
  );
  return posts
    .slice(0, homes.length)
    .map((who, i) => ({ ...who, at: places[i] }));
}
