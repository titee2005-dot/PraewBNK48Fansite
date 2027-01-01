// What can be chosen for a carriage. The page itself has the same lists in
// public/praew19thbirthday/art.js, and a test keeps the two alike.
export const coats: Record<string, string[]> = {
  alpaca: ["milk", "matcha", "thai", "banof", "straw", "choco"],
  rabbit: ["white", "sky", "latte", "cream", "lemon", "lop", "mint"],
  cat: ["duo", "orange", "black", "white", "tabby", "calico", "grey", "siam"],
  dog: ["chi", "white", "cream", "gold", "duo"],
  mbear: ["red", "teddy"],
  mham: ["gold"],
  mouse: ["grey", "cream"],
  squirrel: ["red"],
  fox: ["orange"],
  tiger: ["orange"],
  monkey: ["brown", "gold"],
  deer: ["rein"],
  roo: ["brown"],
  fly: ["blue"],
};
export const wears = [
  "none",
  "party",
  "cupcake",
  "station",
  "baker",
  "flower",
  "royal",
  "cheer",
  "tea",
  "banana",
];
export const cars = ["classic", "cake", "garden", "cafe", "gift", "star"];
// A look is written as animal-colour-costume-carriage.
export function isLook(look: string) {
  const [kind, coat, wear, car, ...more] = look.split("-");
  return (
    !more.length &&
    Object.hasOwn(coats, kind) &&
    coats[kind].includes(coat) &&
    wears.includes(wear) &&
    cars.includes(car)
  );
}
