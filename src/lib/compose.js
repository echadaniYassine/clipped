// Draws the edited image: a background, then the cut-out subject on top.
// The same function draws the preview (small canvas) and the export (full size),
// so what you see is what you download.
//
// background: { kind: "transparent" }
//           | { kind: "color", color }          (a CSS colour)
//           | { kind: "blur" }                  (the original photo, blurred)
//           | { kind: "image", bitmap }         (the user's own image, cover-fit)
export const BLUR_RATIO = 0.015; // blur radius = 1.5% of the long side

export function drawComposite(context, width, height, { cutout, original, background, flatten }) {
  context.clearRect(0, 0, width, height);
  if (background.kind === "color") {
    context.fillStyle = background.color;
    context.fillRect(0, 0, width, height);
  } else if (background.kind === "blur") {
    const radius = Math.max(2, Math.round(Math.max(width, height) * BLUR_RATIO));
    context.save();
    context.filter = `blur(${radius}px)`;
    // Draw a little larger so the blur doesn't fade to transparent at the edges.
    const pad = radius * 2;
    context.drawImage(original, -pad, -pad, width + 2 * pad, height + 2 * pad);
    context.restore();
  } else if (background.kind === "image") {
    drawCover(context, background.bitmap, width, height);
  } else if (flatten) {
    // JPG has no transparency: white behind the subject.
    context.fillStyle = flatten;
    context.fillRect(0, 0, width, height);
  }
  context.drawImage(cutout, 0, 0, width, height);
}

// Draws an image so it covers the whole canvas, centred (like CSS object-fit: cover).
export function drawCover(context, image, width, height) {
  const scale = Math.max(width / image.width, height / image.height);
  const w = image.width * scale;
  const h = image.height * scale;
  context.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);
}

// Size that fits inside a long side of `max` px, keeping the aspect ratio.
export function fitLongSide(width, height, max) {
  if (!max || Math.max(width, height) <= max) return { width, height };
  const scale = max / Math.max(width, height);
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

// RGBA pixels for the three layers the editor needs, from the worker's result.
export function buildLayers({ width, height, original, alpha, refined }) {
  const raw = new Uint8ClampedArray(original);
  const mask = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < alpha.length; i++) {
    raw[4 * i + 3] = alpha[i];
    mask[4 * i] = mask[4 * i + 1] = mask[4 * i + 2] = alpha[i];
    mask[4 * i + 3] = 255;
  }
  return { raw, mask, refined: refined ?? null };
}
