// Prepares the background-removal models that the site serves from /models/.
//
// For each model in src/lib/model-config.js:
// 1. Downloads the pinned files from Hugging Face (once; kept in .cache/models,
//    git-ignored) and checks their SHA-256.
// 2. Rewrites the graph with scripts/split-wide-nodes.cjs so it runs on GPUs
//    with low WebGPU limits (see that script).
// 3. Writes the result to public/models/<localId>/ (git-ignored).
//
// Runs before `dev` and `build`. Skips work that is already done.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { MODELS } from "../src/lib/model-config.js";

const path = (relative) => fileURLToPath(new URL(relative, import.meta.url));
const sha256 = (file) => createHash("sha256").update(readFileSync(file)).digest("hex");
const script = path("./split-wide-nodes.cjs");
const ONNX = "onnx/model_fp16.onnx";

async function download(model, cacheDir, name, expected) {
  const target = cacheDir + name;
  if (existsSync(target) && sha256(target) === expected) return target;
  const url = `https://huggingface.co/${model.repo}/resolve/${model.revision}/${name}`;
  console.log(`Downloading ${url}`);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  const actual = createHash("sha256").update(bytes).digest("hex");
  if (actual !== expected) throw new Error(`${name}: SHA-256 ${actual}, expected ${expected}`);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, bytes);
  return target;
}

for (const model of MODELS) {
  const cacheDir = path(`../.cache/models/${model.repo}/${model.revision}/`);
  const outDir = path(`../public/models/${model.localId}/`);
  mkdirSync(outDir + "onnx", { recursive: true });

  const sources = {};
  for (const [name, expected] of Object.entries(model.files)) {
    sources[name] = await download(model, cacheDir, name, expected);
  }
  for (const name of Object.keys(model.files)) {
    if (name !== ONNX) copyFileSync(sources[name], outDir + name);
  }

  // Re-run the rewrite only when its source or the script changed.
  const target = outDir + ONNX;
  const stamp = cacheDir + "rewrite.stamp"; // kept out of public/
  const wanted = `${model.files[ONNX]} ${sha256(script)}`;
  if (!existsSync(target) || !existsSync(stamp) || readFileSync(stamp, "utf8") !== wanted) {
    execFileSync(process.execPath, [script, sources[ONNX], target], { stdio: "inherit" });
    writeFileSync(stamp, wanted);
  }
  console.log(`Model ready in public/models/${model.localId}`);
}
