"use client";
// Tells phone and tablet visitors that Clipped needs a computer: removing a
// background peaks at about 7 GB of memory (measured, see README), more than
// most phones and tablets have, so the browser would likely stop the tab. The
// upload stays available, for the few devices that can cope.
//
// The server can't know the device, so it renders nothing and the notice
// appears after hydration (useSyncExternalStore: no state set in an effect).
import { useSyncExternalStore } from "react";
import { Monitor } from "lucide-react";

function isPhoneOrTablet() {
  if (navigator.userAgentData?.mobile) return true;
  if (/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)) return true;
  // iPadOS asks for desktop pages and says "Macintosh", but has a touch screen.
  return /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
}

const subscribe = () => () => {};

export default function PhoneNotice({ title, body }) {
  const show = useSyncExternalStore(subscribe, isPhoneOrTablet, () => false);
  if (!show) return null;
  return (
    <div role="note" className="flex max-w-[35rem] gap-3 rounded-2xl bg-coral-soft p-4 text-ink">
      <Monitor aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-coral" />
      <div>
        <p className="font-semibold">{title}</p>
        <p className="mt-1 text-sm leading-5">{body}</p>
      </div>
    </div>
  );
}
