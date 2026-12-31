import type { Home } from "./live";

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
  post?: Post;
};
export const homes: Home[] = Array.from({ length: 32 }, (_, n) => [
  Math.round(56 + n * 44.8),
  [704, 646, 728, 676][n % 4],
  44,
  9,
]);
const middle = 750;
const far = (home: Home) => Math.abs(home[0] - middle);

// Every animal belongs to a message. They live nearest the gate, newest first.
export function settle(posts: Someone[]) {
  const places = [...homes].sort((a, b) => far(a) - far(b));
  return posts
    .slice(0, homes.length)
    .map((who, i) => ({ ...who, at: places[i] }));
}
