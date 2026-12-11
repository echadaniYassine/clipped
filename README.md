# Clipped

Remove the background of a photo **entirely in your browser**. The image never leaves your device: the model runs on your graphics card (WebGPU), or on your processor (WebAssembly) when that isn't available.

**Live demo: [clipped-one.vercel.app](https://clipped-one.vercel.app)**

A portfolio demo by Yassine Echadani, the project after [Dossier](https://github.com/echadaniYassine/dossier). No account, no payments, no tracking.

![Clipped editor: a photo with its background removed, next to the edit panel](docs/screenshot.webp)

## What it does

- **Removes the background** of a JPG, PNG, WebP or HEIC photo, at its full resolution.
- **Edge refine** smooths the edge of the cut-out and removes the colour fringe left by the old background. It is on by default and can be switched off to compare.
- **Compare** before and after with a slider, or view the mask alone.
- **Refine brush** to erase or restore by hand, with undo and redo.
- **New background**: transparent, a solid colour, a blurred copy of the photo, or your own image.
- **Export** as PNG or WebP (both keep transparency) or JPG. The file size is shown before you download.
- **Works offline** after the first image, and can be installed as an app.
- English and French, light and dark themes. It works with a keyboard and a screen reader.

## How it works

1. **Decoding.** The browser decodes the photo, including HEIC.
2. **The model.** A Web Worker runs **BiRefNet_lite** (fp16, 1024 × 1024 input) with [Transformers.js](https://github.com/huggingface/transformers.js) 4.3.2 and onnxruntime-web on WebGPU. When WebGPU is missing or fails, it falls back to a 512 × 512 export of the same model on the CPU (WebAssembly). The model downloads once: about 115 MB, or 98 MB for the CPU model. After that, it is read from the browser's cache.
3. **Edge refine.** The mask is scaled back to the photo's full size. A **colour guided filter** (radius 8, eps 1e-3) and **colour decontamination** then run, but only on pixels that are already partly transparent. They work in 512-row strips, so memory stays bounded on very large photos.
4. **Editing and export.** The editor draws the cut-out, your brush strokes and the chosen background on one canvas, and exports from it.

**Why the model is rewritten.** The stock model would not run in onnxruntime-web on my GPU. On WebGPU it needs 17 storage buffers where the limit is 16, and the WebAssembly build ran out of memory. `scripts/split-wide-nodes.cjs` rewrites the graph: wide Concat and Split nodes become trees, and Sum becomes Add. The rewritten model's masks match the original's within 1/255.

## Benchmark (honest)

### Quality

**The test set.** 35 photos (34 from Unsplash, 1 from Pexels, under their free licenses), chosen to be hard, in 8 groups: hair, fur, glass, shadows, low contrast, products, groups of people and fine structure. There are no ID-style headshots and no phone photos in the set. The images are not in this repo.

**How it was scored.** I judged every cut-out by eye, from 1 (unusable) to 4 (ready to use). This is one person's judgement, not a metric against hand-made masks. These scores come from the same pipeline run in Node.js, not from the browser.

| Group | Raw BiRefNet_lite | With edge refine |
|---|---|---|
| Hair (6 photos) | 1.67 | 4.00 |
| Fur (4) | 1.50 | 4.00 |
| Each of the other 6 groups (25) | 3.00 to 4.00 | 4.00 |
| **All 35** | **3.00** (23 usable, 17 ready) | **4.00** (all 35 ready) |

**Edge refine makes the difference on hair and fur.** The raw mask leaves a halo of the old background around them. An earlier version ran the refinement over the whole image, and it made 4 good photos worse: a glass, two products and a group. Limiting it to the edge pixels fixed that.

**MODNet was tested too and not used.** It is made for portraits only. On hair it averaged 2.0 against 1.67 for raw BiRefNet_lite, but 2 of the 3 group photos came out unusable. With edge refine, BiRefNet_lite scores 4 on all of those photos.

### Where it fails

- **The CPU model (512 px) is weaker.** 30 of the 35 masks came out close to the GPU model's. The other 5 failed: on 3 product photos it picked a different subject, and on a potted plant and on thin branches it returned an empty mask.
- **Photos with more than one subject.** The model decides what the subject is, and it can pick the wrong one. The brush is then the fix.
- **Details smaller than the 1024 px mask can show.** Stray hairs, thin straps and mesh rely on edge refine, and sometimes need the brush.
- **Subject and background in similar colours.** Low contrast scored well on this set, but it is a known weakness of this kind of model.

### Speed and memory in the browser

These are my own measurements on one laptop: Intel Core i5-8350U with Intel UHD 620 graphics, 16 GB RAM, Chrome 156. They were taken on the production build, in a clean headless profile, with the model already cached.

| Photo | Whole job (model and edge refine) | Peak memory, all Chrome processes |
|---|---|---|
| 12 MP (3294 × 4032) | about 42 s | about 7.3 GB |
| 52 MP (6536 × 8000) | about 76 s | about 7.6 GB |

- **The main open problem is memory.** Most of the peak comes from the model step on WebGPU, which hardly depends on photo size. **That is too much for most phones.**
- **Editing:** after processing, the editor holds about 1.2 GB for a 12 MP photo. A brush stroke takes well under a second, and a PNG export takes about 1 s.
- **Lighthouse 13.8 (mobile):** the Home page scores 100 in all four categories. The editor scores 97 for performance and 100 for accessibility and best practices. Its SEO score is 63 because the editor is kept out of search results on purpose.
- **axe-core 4.14:** no violations on any screen, in both languages and both themes.

### Privacy check

I logged every request made by the page, its Web Worker and the service worker during a full run on the production build (open, remove the background, export):
- All requests were `GET` requests to the site itself.
- None of them carried a body.
- No other host was contacted.

The same run also works with the network cut. The site's Privacy page lists exactly what is stored on your device.

## Stack

- Next.js 16.5 (App Router), React 19, JavaScript, Tailwind CSS 4.3
- Transformers.js 4.3.2 and onnxruntime-web (WebGPU, with a WebAssembly fallback), in a Web Worker
- Serwist 9.6 for offline support, as in Dossier
- Vitest unit tests and ESLint; accessibility and performance checked with axe-core and Lighthouse
- English and French, one dictionary per language. A check before every build makes sure both dictionaries have the same keys.

## Run it

```
npm install
npm run dev
```

- `npm run dev` starts the development server. Before it starts, `scripts/prepare-model.mjs` prepares the model: it downloads the pinned files from Hugging Face once, checks their SHA-256, rewrites them, and writes them to `public/models/` (git-ignored).
- `npm run build` then `npm start` gives the production build. Offline support only works there.
- `npm test` runs the unit tests, and `npm run lint` runs ESLint.

## Credits and licenses

- **BiRefNet** by Peng Zheng et al., [MIT license](https://github.com/ZhengPeng7/BiRefNet). ONNX export: [onnx-community/BiRefNet_lite-ONNX](https://huggingface.co/onnx-community/BiRefNet_lite-ONNX), revision `de15b22`.
- **512 px CPU model:** [studioludens/birefnet-lite-512](https://huggingface.co/studioludens/birefnet-lite-512), MIT license, revision `962e679`.
- **Fonts:** Geist and Geist Mono, under the SIL Open Font License, served from this site.
- **Test photos:** Unsplash and Pexels, under their licenses. They are not redistributed here, except the photo in the screenshot (A02, by Yoann Boyer on Unsplash).
