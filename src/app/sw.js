// Service worker source, as in Dossier. It is NOT part of the page bundle: the
// route in app/serwist/[path]/route.js bundles it with esbuild at build time and
// serves it at /serwist/sw.js. It sits between the page and the network, so
// Clipped keeps working without internet after the first visit.
//
// What is saved where:
// - On install (precache): the app's JS, CSS and fonts, and every page in
//   both languages. A few MB.
// - The model (about 115 MB, or 98 MB for the CPU model) is NOT saved here:
//   Transformers.js already keeps it in the browser's Cache Storage
//   ("transformers-cache") after the first download, and reads it from there.
//   Saving it twice would double the space used.
// - The onnxruntime WebAssembly files (public/ort, 14 or 27 MB) are saved the
//   first time they're used (runtime cache below), since only one of the two
//   is needed on a given device.
import { CacheFirst, ExpirationPlugin, NetworkOnly, Serwist } from "serwist";
import { defaultLocale, locales } from "../i18n/config";

function fallbackLocale(url) {
  const fromPath = url.pathname.split("/")[1];
  if (locales.includes(fromPath)) return fromPath;
  const fromBrowser = (self.navigator.languages ?? []).map((tag) => tag.slice(0, 2)).find((code) => locales.includes(code));
  return fromBrowser ?? defaultLocale;
}

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST,
  // A new version waits until every Clipped tab is closed (switching while a
  // page is open could delete files that page still needs, like the worker).
  skipWaiting: false,
  clientsClaim: true,
  navigationPreload: false,
  runtimeCaching: [
    {
      matcher: ({ request }) => request.mode === "navigate",
      handler: new NetworkOnly(),
    },
    {
      matcher: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith("/ort/"),
      handler: new CacheFirst({
        cacheName: "ort-runtime",
        plugins: [new ExpirationPlugin({ maxEntries: 8 })],
      }),
    },
  ],
  fallbacks: {
    entries: locales.map((locale) => ({
      url: `/${locale}`,
      matcher: ({ request }) => request.destination === "document" && fallbackLocale(new URL(request.url)) === locale,
    })),
  },
});

// Web Workers: Turbopack starts a worker with settings in its URL (#hash or
// ?query). A cached response keeps its own URL without them, so we answer with
// a new Response (no URL), and the worker keeps the URL it asked for.
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.destination !== "worker" || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(
    (async () => {
      const { origin, pathname } = new URL(request.url);
      const cached = await serwist.matchPrecache(origin + pathname);
      if (!cached) return fetch(request);
      return new Response(cached.body, { status: cached.status, headers: cached.headers });
    })()
  );
  event.stopImmediatePropagation();
});

serwist.addEventListeners();
