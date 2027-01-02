import { base } from "@/content/site";
export default function robots() {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/hachicha/"] },
    sitemap: base + "/sitemap.xml",
  };
}
