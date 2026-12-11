# Clipped

Remove the background of an image entirely in your browser. A portfolio demo by Yassine Echadani, following [Dossier](https://github.com/echadaniYassine/dossier).

Status: milestone 0 (setup) done. Design approved in Figma; tokens and fonts (Geist, Geist Mono) are in `src/app/globals.css`.

## Stack

- Next.js 16 (App Router), JavaScript, Tailwind CSS v4
- English and French (`/en`, `/fr`), one dictionary per language, checked before every build
- Light and dark themes from one set of tokens in `src/app/globals.css`
- Planned pipeline (milestone 1 result): BiRefNet_lite (MIT, fp16, 1024 px) in a Web Worker, then a guided filter and colour decontamination, each a separate option

## Scripts

- `npm run dev`: development server
- `npm run build`: dictionary check, then production build
- `npm run lint`: ESLint
- `npm test`: Vitest unit tests
