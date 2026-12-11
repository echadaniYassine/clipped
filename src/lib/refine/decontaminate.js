// Colour decontamination: the alpha is unchanged, but for edge pixels
// (0.02 < alpha < 0.98) the foreground colour is re-estimated as
//   F = (I − (1 − a)·B) / a
// with B the local mean background colour (radius 20 px). This removes the
// old background colour that bleeds into hair and fur (the "halo").
// Ported from the milestone 1 benchmark (refine.js), unchanged.
import { boxMean, mul } from "./box-mean";

const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const DECON_RADIUS = 20;

// Local mean colour of the pixels where mask = 1, radius R. Returns [r, g, b, weight].
function localMeanColor(I, mask, W, H, R) {
  const w = boxMean(mask, W, H, R);
  const out = I.map((c) => boxMean(mul(c, mask), W, H, R));
  for (let i = 0; i < w.length; i++) {
    const d = w[i] > 1e-6 ? w[i] : 1;
    out[0][i] /= d;
    out[1][i] /= d;
    out[2][i] /= d;
  }
  return [...out, w];
}

// I = original [R, G, B] in [0, 1]; alpha in [0, 1]. Returns new [R, G, B].
export function decontaminate(I, alpha, W, H) {
  const N = W * H;
  const fgM = new Float32Array(N);
  const bgM = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    fgM[i] = alpha[i] > 0.95 ? 1 : 0;
    bgM[i] = alpha[i] < 0.05 ? 1 : 0;
  }
  const [Br, Bg, Bb, Bw] = localMeanColor(I, bgM, W, H, DECON_RADIUS);
  const [Fr, Fg, Fb, Fw] = localMeanColor(I, fgM, W, H, DECON_RADIUS);
  const C = [new Float32Array(I[0]), new Float32Array(I[1]), new Float32Array(I[2])];
  for (let i = 0; i < N; i++) {
    const a = alpha[i];
    if (a <= 0.02 || a >= 0.98 || Bw[i] < 1e-3) continue;
    // Almost transparent: the formula is unstable, use the local foreground colour.
    if (a < 0.1) {
      if (Fw[i] > 1e-3) {
        C[0][i] = Fr[i];
        C[1][i] = Fg[i];
        C[2][i] = Fb[i];
      }
      continue;
    }
    C[0][i] = clamp01((I[0][i] - (1 - a) * Br[i]) / a);
    C[1][i] = clamp01((I[1][i] - (1 - a) * Bg[i]) / a);
    C[2][i] = clamp01((I[2][i] - (1 - a) * Bb[i]) / a);
  }
  return C;
}
