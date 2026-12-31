export type Sheet = {
  w: number;
  h: number;
  x: number;
  y: number;
  c: number;
  s: number;
  top: number;
  sp: string;
  an: Record<string, [number, number]>;
  // a second picture with more movements, fetched later
  more?: { id: string; an: Record<string, [number, number]> };
  // Two people, each drawn by herself further down in the same picture: every step and every breath
  // with the head turned several ways, then small pieces that change the eyes or the mouth.
  solo?: {
    w: number;
    h: number;
    x: [number, number];
    y: number;
    c: number;
    top: number;
    steps: number;
    breaths: number;
    settles: number;
    ways: number;
    // width, height, how many side by side, where they begin, the smallest x and y
    bit: [number, number, number, number, number, number];
    // four letters for each piece: which one, and where on her it goes
    bits: string;
  };
};
export type Home = [x: number, y: number, dx: number, dy: number];
export type Animal<T> = {
  c: T;
  x: number;
  y: number;
  home: Home;
  out?: number;
};
export type Place = { x: number; head: number; foot: number };
export type Mood = {
  party?: boolean;
  gaze?: boolean;
  fire?: number;
  y27?: boolean;
  tilt?: number;
};
type Look = {
  id: string;
  wear?: string;
  name?: string;
  mine?: boolean;
  // Two people in one picture: the name of the left one, then the right one.
  pair?: [string, string];
};
export type MapOptions<T> = Mood & {
  world: unknown;
  kind: "n" | "m";
  art: (name: string, kind: string) => string;
  meta: (id: string) => Sheet;
  url: (id: string) => string;
  cast: (T & { at: Home; st?: string; len?: number })[];
  x?: number;
  seed?: number;
  sleepy?: boolean;
  font?: string;
  hintText?: string;
  mineText?: string;
  reads: (c: T) => boolean;
  room: (c: T) => number;
  onReady?: () => void;
  onPick: (a: Animal<T> | null, place: Place | null) => void;
};
export type LiveMap<T> = {
  act: Animal<T>[];
  tap: (a: Animal<T> | null, calm?: boolean) => void;
  drop: (c: T, home?: Home) => Promise<Animal<T> | null>;
  swap: (a: Animal<T>, c: T) => Promise<boolean>;
  leave: (a: Animal<T>) => void;
  release: () => void;
  near: (a: { x: number }, edge?: number) => boolean;
  // The emptiest spot in view.
  spot: () => Home;
  set: (mood: Mood) => void;
  hint: (a: Animal<T> | null) => void;
  look: (a: Animal<T>) => void;
  // The camera goes to somebody and stays with them until the map is touched.
  find: (a: Animal<T>) => void;
  pan: (dx: number) => void;
  stop: () => void;
  stat: () => {
    slow: number;
    cam: number;
    vw: number;
    s: number;
    top: number;
    n: number;
    fw: number;
  };
};
export function mount<T extends Look>(
  canvas: HTMLCanvasElement,
  options: MapOptions<T>,
): LiveMap<T>;
export function stroll(
  canvas: HTMLCanvasElement,
  options: {
    world: unknown;
    kind: "n" | "m";
    art: (name: string, kind: string) => string;
    look: () => Sheet & { url: string };
    head?: number;
    foot?: number;
    x?: number;
  },
): { stop: () => void; show: (hold?: number) => void };
// The pictures of the town that a screen of this width needs before it can show anything.
export function firstOnes(width: number): string[];
export function pic(url: string): Promise<HTMLImageElement>;
