// onnxruntime-web (used by Transformers.js) needs its WebAssembly runtime at
// run time. By default Transformers.js fetches it from cdn.jsdelivr.net; this
// copies it from node_modules to public/ort instead, so the site only loads
// files from its own domain (plus the model). Runs before `dev` and `build`;
// the copy is git-ignored. The version always matches the installed package.
import { cpSync, mkdirSync, readFileSync, rmSync } from "node:fs";

const from = new URL("../node_modules/onnxruntime-web/dist/", import.meta.url);
const to = new URL("../public/ort/", import.meta.url);
const { version } = JSON.parse(readFileSync(new URL("../package.json", from), "utf8"));

rmSync(to, { recursive: true, force: true });
mkdirSync(to, { recursive: true });
// ".asyncify" is the default build (WASM and WebGPU); the plain build is the
// fallback for Safari before 26 without WebGPU (same choice Transformers.js makes).
for (const name of ["ort-wasm-simd-threaded.asyncify", "ort-wasm-simd-threaded"]) {
  for (const ext of ["mjs", "wasm"]) cpSync(new URL(`${name}.${ext}`, from), new URL(`${name}.${ext}`, to));
}
console.log(`onnxruntime-web ${version} runtime copied to public/ort`);
