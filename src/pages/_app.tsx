import type { AppProps } from "next/app";
import localFont from "next/font/local";
import Head from "next/head";
import "@/countdown/map.css";
import "@/countdown/team.css";

// Only for the New Year map. It fills the screen by itself, so its pages are in this folder and
// not in src/app, where every page gets the menu, the footer and the styles of the site.
const headThai = localFont({
  src: [
    { path: "../countdown/fonts/mitr-thai-400.woff2", weight: "400" },
    { path: "../countdown/fonts/mitr-thai-500.woff2", weight: "500" },
  ],
  variable: "--head-thai",
  // The letters of the other files come from those files, not from a stand-in for this one.
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value: "U+2D7, U+303, U+331, U+E01-E5B, U+200C-200D, U+25CC",
    },
  ],
});
const headLatin = localFont({
  src: [
    { path: "../countdown/fonts/mitr-latin-400.woff2", weight: "400" },
    { path: "../countdown/fonts/mitr-latin-500.woff2", weight: "500" },
  ],
  variable: "--head-latin",
});
const readThai = localFont({
  src: "../countdown/fonts/plex-thai-400.woff2",
  weight: "400",
  variable: "--read-thai",
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value: "U+2D7, U+303, U+331, U+E01-E5B, U+200C-200D, U+25CC",
    },
  ],
});
const readLatin = localFont({
  src: "../countdown/fonts/plex-latin-400.woff2",
  weight: "400",
  variable: "--read-latin",
});
const words = [
  "words",
  headThai.variable,
  headLatin.variable,
  readThai.variable,
  readLatin.variable,
].join(" ");

export default function App({ Component, pageProps }: AppProps) {
  return (
    <div className={words}>
      <Head>
        {/* The page gets shorter when the keyboard opens, so the button stays above it. */}
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content"
        />
        <meta name="theme-color" content="#171246" />
        <link rel="icon" href="/icon.png" />
        <link rel="apple-touch-icon" href="/apple-icon.png" />
      </Head>
      <Component {...pageProps} />
    </div>
  );
}
