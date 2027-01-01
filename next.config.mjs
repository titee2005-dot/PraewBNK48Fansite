const dev = process.env.NODE_ENV === "development";
// Next.js and the theme script are inline, so script-src needs 'unsafe-inline' without a nonce.
const csp = (connect = "") =>
  [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://i.ytimg.com https://bnk48ota.com https://*.fbcdn.net https://img.bnk48cdn.net",
    "font-src 'self'",
    `connect-src 'self'${dev ? " ws:" : ""}${connect}`,
    // A story's clip plays from memory.
    "media-src 'self' blob:",
    "frame-src https://www.youtube-nocookie.com https://www.instagram.com https://www.tiktok.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
  ].join("; ");

const month = 60 * 60 * 24 * 30;
const keep = [{ key: "Cache-Control", value: `public, max-age=${month}` }];

/** @type {import("next").NextConfig} */
export default {
  devIndicators: false,
  images: {
    formats: ["image/avif", "image/webp"],
    // 90 is for the covers, which fill the screen.
    qualities: [75, 90],
    // A changed photo needs a new file name, here and for the files below.
    minimumCacheTTL: month,
    remotePatterns: [
      { protocol: "https", hostname: "bnk48ota.com" },
      { protocol: "https", hostname: "**.fbcdn.net" },
      { protocol: "https", hostname: "i.ytimg.com" },
      // The covers of the articles in src/content/interviews.ts.
      {
        protocol: "https",
        hostname: "thestandard.co",
        pathname: "/wp-content/uploads/**",
      },
      {
        protocol: "https",
        hostname: "img.bnk48cdn.net",
        pathname: "/content/**",
      },
    ],
  },
  experimental: {
    // The admin page shrinks photos first. Vercel itself stops at 4.5 MB.
    serverActions: { bodySizeLimit: "5mb" },
  },
  redirects() {
    return [
      { source: "/gallery/:album", destination: "/gallery", permanent: false },
    ];
  },
  // The birthday train is a page by itself, in public/praew19thbirthday.
  rewrites() {
    return [
      {
        source: "/praew19thbirthday",
        destination: "/praew19thbirthday/index.html",
      },
    ];
  },
  headers() {
    return [
      { source: "/praew19thbirthday/fonts/:path*", headers: keep },
      { source: "/images/:path*", headers: keep },
      { source: "/:clip(.+\\.mp4)", headers: keep },
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp() },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
      {
        // Clips go straight to the Blob store, as they are larger than what Vercel takes in.
        source: "/admin",
        headers: [
          {
            key: "Content-Security-Policy",
            value: csp(" https://vercel.com"),
          },
        ],
      },
      // The worker that reads timetables on the admin page. A worker answers to the policy it
      // was sent with, so WebAssembly stays off for every page.
      {
        source: "/ocr/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value:
              "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'",
          },
        ],
      },
    ];
  },
};
