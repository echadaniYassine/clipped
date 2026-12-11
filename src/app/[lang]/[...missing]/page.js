// Catch-all route segment: any /en/... or /fr/... URL that matches no page
// lands here and shows our styled 404 (not-found.js), inside the normal
// layout, so <html lang>, the Nav and the Footer are all there.
import { notFound } from "next/navigation";

// With Cache Components, generateStaticParams must return at least one
// entry. We prerender one sample path; every other path still matches at
// request time and shows the same 404.
export function generateStaticParams() {
  return [{ missing: ["not-found"] }];
}

export default function MissingPage() {
  notFound();
}