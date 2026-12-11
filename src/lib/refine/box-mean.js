// Mean over a (2r+1)×(2r+1) window around every pixel, in O(1) per pixel
// (running sums, first along rows, then along columns). At the borders the
// window is clipped and the sum is divided by the real number of pixels.
// Ported from the milestone 1 benchmark (refine.js), unchanged.
export function boxMean(src, W, H, r) {
  const tmp = new Float32Array(W * H);
  const out = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    const o = y * W;
    let s = 0;
    for (let x = 0; x <= Math.min(r, W - 1); x++) s += src[o + x];
    for (let x = 0; x < W; x++) {
      const x0 = x - r;
      const x1 = x + r;
      tmp[o + x] = s / (Math.min(x1, W - 1) - Math.max(x0, 0) + 1);
      if (x1 + 1 < W) s += src[o + x1 + 1];
      if (x0 >= 0) s -= src[o + x0];
    }
  }
  const col = new Float64Array(W);
  for (let y = 0; y <= Math.min(r, H - 1); y++) {
    const o = y * W;
    for (let x = 0; x < W; x++) col[x] += tmp[o + x];
  }
  for (let y = 0; y < H; y++) {
    const n = Math.min(y + r, H - 1) - Math.max(y - r, 0) + 1;
    const o = y * W;
    for (let x = 0; x < W; x++) out[o + x] = col[x] / n;
    const add = y + r + 1;
    const sub = y - r;
    if (add < H) {
      const oa = add * W;
      for (let x = 0; x < W; x++) col[x] += tmp[oa + x];
    }
    if (sub >= 0) {
      const os = sub * W;
      for (let x = 0; x < W; x++) col[x] -= tmp[os + x];
    }
  }
  return out;
}

// Element-wise product of two arrays of the same length.
export function mul(a, b) {
  const o = new Float32Array(a.length);
  for (let i = 0; i < a.length; i++) o[i] = a[i] * b[i];
  return o;
}
