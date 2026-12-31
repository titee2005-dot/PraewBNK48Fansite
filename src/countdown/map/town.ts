import type { Home } from "./live";

// Where the animals live along the river, and who lives there before the messages arrive.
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
  pet?: "lucky" | "yuki";
};
export const homes: Home[] = Array.from({ length: 32 }, (_, n) => [
  Math.round(56 + n * 44.8),
  [704, 646, 728, 676][n % 4],
  44,
  9,
]);
const pets: (Someone & { at: Home; st?: string; len?: number })[] = [
  {
    id: "lucky",
    name: "ลัคกี้",
    pet: "lucky",
    at: [742, 716, 26, 8],
    st: "sit",
    len: 10,
  },
  { id: "yuki", name: "ยูกิ", pet: "yuki", at: [676, 684, 30, 10] },
];
// From the ice on the left to the pond on the right.
const neighbours = [
  "penguin-blue-rain",
  "penguin-chick-xmas",
  "penguin-emperor-none",
  "penguin-gentoo-none",
  "alpaca-white-xmas",
  "penguin-chin-bee",
  "cat-fold-berry",
  "alpaca-caramel-none",
  "rabbit-white-berry",
  "alpaca-night-witch",
  "cat-orange-none",
  "alpaca-pink-idol",
  "cat-siam-idol",
  "alpaca-cream-bow",
  "rabbit-dutch-bow",
  "cat-calico-yukata",
  "dog-dc-bow",
  "cat-black-witch",
  "alpaca-caramel-yukata",
  "rabbit-brown-none",
  "rabbit-lop-bow",
  "alpaca-lilac-thai",
  "cat-white-bow",
];
const middle = 750;
const far = (home: Home) => Math.abs(home[0] - middle);

// Messages live nearest the gate, newest first. Neighbours without a message fill the rest.
export function settle(posts: Someone[], size = 32) {
  const free = homes
    .filter((h) => Math.abs(h[0] - 742) > 20 && Math.abs(h[0] - 676) > 20)
    .sort((a, b) => far(a) - far(b));
  const cast = pets.map((p) => ({ ...p }));
  for (const post of posts.slice(0, size - pets.length))
    cast.push({ ...post, at: free.shift()! });
  const few = Math.max(0, 25 - cast.length);
  const every = Math.max(1, neighbours.length / Math.max(1, few));
  const rest = free.sort((a, b) => a[0] - b[0]);
  const gap = rest.length / Math.max(1, few);
  for (let i = 0; i < few; i++)
    cast.push({
      id: neighbours[Math.floor(i * every)],
      wear: neighbours[Math.floor(i * every)].split("-")[2],
      at: rest[Math.floor(i * gap)],
    });
  return cast;
}
