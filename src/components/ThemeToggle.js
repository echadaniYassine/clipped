"use client";
// Client Component: reads and changes the theme in the browser.
// One button, pressed = dark theme. Choosing the same theme as the system
// forgets the saved choice, so the site follows the system again.
import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { THEME_KEY } from "@/lib/theme";

const DARK_QUERY = "(prefers-color-scheme: dark)";

function systemTheme() {
  return window.matchMedia(DARK_QUERY).matches ? "dark" : "light";
}

function currentTheme() {
  return document.documentElement.dataset.theme ?? systemTheme();
}

// Re-render when the system theme changes, or when any ThemeToggle on the
// page (header or mobile menu) switches it.
function subscribe(onChange) {
  const media = window.matchMedia(DARK_QUERY);
  media.addEventListener("change", onChange);
  window.addEventListener("themechange", onChange);
  return () => {
    media.removeEventListener("change", onChange);
    window.removeEventListener("themechange", onChange);
  };
}

export default function ThemeToggle({ label, showLabel = false }) {
  // useSyncExternalStore reads a value that lives outside React (here, the
  // <html> attribute and the system setting). The server can't know it, so
  // it renders "light", and React updates the button right after hydration.
  const theme = useSyncExternalStore(subscribe, currentTheme, () => "light");

  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    const root = document.documentElement;
    try {
      if (next === systemTheme()) {
        delete root.dataset.theme;
        localStorage.removeItem(THEME_KEY);
      } else {
        root.dataset.theme = next;
        localStorage.setItem(THEME_KEY, next);
      }
    } catch {
      root.dataset.theme = next; // storage blocked: still switch for this page
    }
    window.dispatchEvent(new Event("themechange"));
  }

  const Icon = theme === "dark" ? Sun : Moon;

  return (
    <button
      type="button"
      aria-pressed={theme === "dark"}
      aria-label={showLabel ? undefined : label}
      onClick={toggle}
      className={
        showLabel
          ? "flex min-h-11 w-full items-center gap-3 rounded-2xl px-4 font-medium hover:bg-canvas focus-visible:outline-2 focus-visible:outline-brand"
          : "flex size-11 items-center justify-center rounded-full border border-line bg-surface text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      }
    >
      <Icon aria-hidden="true" className="size-5" strokeWidth={2} />
      {showLabel && label}
    </button>
  );
}