// Refine brush geometry. A stroke is a list of points in image pixels; it is
// painted as round stamps spaced along each segment, so fast drags leave no gaps.
export const BRUSH_MIN = 4;
export const BRUSH_MAX = 400;
export const BRUSH_DEFAULT = 56;

// Points from a to b (a excluded, b included), at most `size / 4` apart.
export function stampsBetween(a, b, size) {
  const spacing = Math.max(1, size / 4);
  const distance = Math.hypot(b.x - a.x, b.y - a.y);
  const count = Math.max(1, Math.ceil(distance / spacing));
  const points = [];
  for (let i = 1; i <= count; i++) {
    const t = i / count;
    points.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
  }
  return points;
}

// [ and ] change the size by about 15%, like most image editors.
export function stepSize(size, direction) {
  const next = direction > 0 ? Math.ceil(size * 1.15) : Math.floor(size / 1.15);
  return Math.min(BRUSH_MAX, Math.max(BRUSH_MIN, next));
}
