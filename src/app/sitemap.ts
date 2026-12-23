import { base, openPages } from "@/content/site";
export default function sitemap() {
  // The site is static, so a build is the moment its content last changed.
  const lastModified = new Date();
  return ["", ...openPages].map((path) => ({
    url: base + "/" + path,
    lastModified,
  }));
}
