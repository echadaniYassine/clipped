// Route Handler that builds and serves the service worker (app/sw.js) at
// /serwist/sw.js, as in Dossier. It runs once at build time (force-static):
// Serwist lists the files to save for offline use, injects that list into the
// worker and bundles it with esbuild.
import { spawnSync } from "node:child_process";
import { createSerwistRoute } from "@serwist/turbopack";
import { locales } from "@/i18n/config";

const PAGES = ["", "/editor", "/privacy"];

// Pages have no hash in their URL, so they get a "revision": when it changes
// (each deploy), the service worker downloads them again.
const revision =
  process.env.VERCEL_GIT_COMMIT_SHA ||
  spawnSync("git", ["rev-parse", "HEAD"], { encoding: "utf-8" }).stdout?.trim() ||
  crypto.randomUUID();

export const { dynamic, dynamicParams, revalidate, generateStaticParams, GET } = createSerwistRoute({
  swSrc: "src/app/sw.js",
  useNativeEsbuild: true,
  additionalPrecacheEntries: locales.flatMap((locale) => PAGES.map((page) => ({ url: `/${locale}${page}`, revision }))),
  // The app's JS, CSS and fonts, and the icons. The model and the onnxruntime
  // files are cached separately (see sw.js).
  globPatterns: [".next/static/**/*.{js,css,woff2}", "public/icons/*.png"],
  // The HEIC decoder and the inference library are big lazy chunks: the
  // default 2 MB limit would leave them out and break offline use.
  maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
});
