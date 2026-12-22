import { pages, albums, base } from "@/content/site";
export default function sitemap() {
  return [
    "",
    ...Object.keys(pages),
    ...albums.map((a) => "gallery/" + a.slug),
  ].map((path) => ({ url: base + "/" + path }));
}
