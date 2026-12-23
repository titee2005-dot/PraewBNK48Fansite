import { base } from "@/content/site";
export default function robots() {
  return {
    rules: { userAgent: "*", allow: "/", disallow: "/admin" },
    sitemap: base + "/sitemap.xml",
  };
}
