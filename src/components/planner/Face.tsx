import Image from "next/image";
import { roster } from "@/content/members";

// Where the portrait of a member is. Guests have none.
export const faceOf = (name: string) =>
  roster.includes(name)
    ? `/images/members/${name.toLowerCase()}.webp`
    : undefined;
// The same one larger and down to the waist, for a picture to share.
export const portraitOf = (name: string) =>
  faceOf(name)?.replace("/members/", "/portraits/");
// The portrait, or the first letter of a guest's name. The files are small already,
// so they skip the image service.
export function Face({ name, size = 60 }: { name: string; size?: number }) {
  const src = faceOf(name);
  return src ? (
    <Image
      className="planFace"
      src={src}
      width={size}
      height={size}
      unoptimized
      alt=""
    />
  ) : (
    <span
      className="planFace"
      style={{ width: size, height: size, fontSize: size * 0.42 }}
      aria-hidden
    >
      {name[0]}
    </span>
  );
}
