"use client";
// Registers the service worker (app/sw.js, served at /serwist/sw.js) on every
// page, so the editor works offline too. Only in production builds: in
// `next dev` files change all the time and a cached copy would hide edits.
import { useEffect } from "react";

export const SW_URL = "/serwist/sw.js";

export default function RegisterServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register(SW_URL, { scope: "/", updateViaCache: "none" }).catch(() => {
      // No offline mode, but the site still works.
    });
  }, []);
  return null;
}
