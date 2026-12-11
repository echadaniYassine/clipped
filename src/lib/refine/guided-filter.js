// Colour guided filter (He, Sun and Tang, "Guided Image Filtering", 2010) on
// the alpha mask, with the photo's RGB as the guide. It makes the mask follow
// the edges that are visible in the photo (hair, fur). Ported from the
// milestone 1 benchmark (refine.js), unchanged.
//
// I = [R, G, B], each a Float32Array in [0, 1]; p = alpha, Float32Array in [0, 1].
// r = window radius in px, eps = smoothing (larger = smoother).
import { boxMean, mul } from "./box-mean";

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

export function guidedFilterColor(I, p, W, H, r, eps) {
  const [Ir, Ig, Ib] = I;
  const N = W * H;
  const mR = boxMean(Ir, W, H, r);
  const mG = boxMean(Ig, W, H, r);
  const mB = boxMean(Ib, W, H, r);
  const mP = boxMean(p, W, H, r);
  const cR = boxMean(mul(Ir, p), W, H, r);
  const cG = boxMean(mul(Ig, p), W, H, r);
  const cB = boxMean(mul(Ib, p), W, H, r);
  const vRR = boxMean(mul(Ir, Ir), W, H, r);
  const vRG = boxMean(mul(Ir, Ig), W, H, r);
  const vRB = boxMean(mul(Ir, Ib), W, H, r);
  const vGG = boxMean(mul(Ig, Ig), W, H, r);
  const vGB = boxMean(mul(Ig, Ib), W, H, r);
  const vBB = boxMean(mul(Ib, Ib), W, H, r);

  // Per-window linear coefficients: a (3 channels) is written into cR/cG/cB, b into mP.
  for (let i = 0; i < N; i++) {
    const mr = mR[i], mg = mG[i], mb = mB[i], mp = mP[i];
    const covR = cR[i] - mr * mp, covG = cG[i] - mg * mp, covB = cB[i] - mb * mp;
    const rr = vRR[i] - mr * mr + eps, rg = vRG[i] - mr * mg, rb = vRB[i] - mr * mb;
    const gg = vGG[i] - mg * mg + eps, gb = vGB[i] - mg * mb, bb = vBB[i] - mb * mb + eps;
    // Inverse of the symmetric 3×3 covariance matrix.
    const i00 = gg * bb - gb * gb, i01 = gb * rb - rg * bb, i02 = rg * gb - gg * rb;
    const i11 = rr * bb - rb * rb, i12 = rb * rg - rr * gb, i22 = rr * gg - rg * rg;
    const det = rr * i00 + rg * i01 + rb * i02;
    const aR = (covR * i00 + covG * i01 + covB * i02) / det;
    const aG = (covR * i01 + covG * i11 + covB * i12) / det;
    const aB = (covR * i02 + covG * i12 + covB * i22) / det;
    cR[i] = aR;
    cG[i] = aG;
    cB[i] = aB;
    mP[i] = mp - aR * mr - aG * mg - aB * mb;
  }
  const maR = boxMean(cR, W, H, r);
  const maG = boxMean(cG, W, H, r);
  const maB = boxMean(cB, W, H, r);
  const mb = boxMean(mP, W, H, r);
  const q = new Float32Array(N);
  for (let i = 0; i < N; i++) q[i] = clamp01(maR[i] * Ir[i] + maG[i] * Ig[i] + maB[i] * Ib[i] + mb[i]);
  return q;
}
