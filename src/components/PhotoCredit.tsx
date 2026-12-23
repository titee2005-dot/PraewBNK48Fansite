import { ArrowUpRight } from "lucide-react";
import type { Photo } from "@/content/site";
import { external } from "./BrandMark";

export function PhotoCredit({ photo }: { photo: Photo }) {
  return (
    <span className="photoCredit">
      <a href={photo.source} {...external}>
        <span>© {photo.credit}</span>
        <ArrowUpRight size={13} aria-label="เปิดโพสต์ต้นทาง" />
      </a>
      {photo.license && (
        <a href={photo.license} {...external}>
          CC BY-SA
        </a>
      )}
    </span>
  );
}
