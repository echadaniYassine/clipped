// Light/dark theme helpers, shared by the switch and the head script.
// A saved choice lives in localStorage under "theme" ("light" or "dark").
// No saved choice means "follow the system setting".
export const THEME_KEY = "theme";

// Runs in <head> before the first paint (see layout.js), so a saved dark
// theme never flashes white. Kept tiny and wrapped in try: localStorage can
// throw when storage is blocked.
export const THEME_SCRIPT = `try{var t=localStorage.getItem("${THEME_KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;