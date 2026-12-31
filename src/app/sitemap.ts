import { articles } from "@/content/interviews";
import { base, openPages } from "@/content/site";
export default function sitemap() {
  // The site is static, so a build is the moment its content last changed.
  const lastModified = new Date();
  const reading = articles.map(({ slug }) => "interviews/" + slug);
  return ["", ...openPages, ...reading].map((path) => ({
    url: base + "/" + path,
    lastModified,
  }));
}
