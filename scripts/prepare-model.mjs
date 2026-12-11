// Prepares the background-removal model that the site serves from /models/.
//
// 1. Downloads the pinned BiRefNet_lite files from Hugging Face (once; kept in
//    .cache/models, git-ignored) and checks their SHA-256.
// 2. Rewrites the graph with scripts/split-wide-nodes.cjs so it runs on GPUs
//    with low WebGPU limits (see that script).
// 3. Writes the result to public/models/<MODEL.localId>/ (git-ignored).
//
// Runs before `dev` and `build`. Skips work that is already done.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { MODEL } from "../src/lib/model-config.js";

// SHA-256 of the files at MODEL.revision (the model file's matches the LFS oid on Hugging Face).
const FILES = {
  "config.json": "50acd2d700ee3d5facdcf3aab2312bb586372726dce8bdd5741bdae0ca6eb84f",
  "preprocessor_config.json": "447d9ccb2c4129ab0ca045fc293e7d79dbc45e293ac1e94818d865db77f65a54",
  "onnx/model_fp16.onnx": "d39b897ceb16ae654c1731f3dba0cf9b368d9cae74b5a57459b455cc8bfec402",
};

const path = (relative) => fileURLToPath(new URL(relative, import.meta.url));
const cacheDir = path(`../.cache/models/${MODEL.revision}/`);
const outDir = path(`../public/models/${MODEL.localId}/`);
const sha256 = (file) => createHash("sha256").update(readFileSync(file)).digest("hex");

async function download(name, expected) {
  const target = cacheDir + name;
  if (existsSync(target) && sha256(target) === expected) return target;
  const url = `https://huggingface.co/${MODEL.repo}/resolve/${MODEL.revision}/${name}`;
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

mkdirSync(outDir + "onnx", { recursive: true });
const sources = {};
for (const [name, expected] of Object.entries(FILES)) sources[name] = await download(name, expected);

copyFileSync(sources["config.json"], outDir + "config.json");
copyFileSync(sources["preprocessor_config.json"], outDir + "preprocessor_config.json");

// Re-run the rewrite only when its source or the script changed.
const model = outDir + "onnx/model_fp16.onnx";
const script = path("./split-wide-nodes.cjs");
const stamp = cacheDir + "rewrite.stamp"; // kept out of public/
const wanted = `${FILES["onnx/model_fp16.onnx"]} ${sha256(script)}`;
if (!existsSync(model) || !existsSync(stamp) || readFileSync(stamp, "utf8") !== wanted) {
  execFileSync(process.execPath, [script, sources["onnx/model_fp16.onnx"], model], { stdio: "inherit" });
  writeFileSync(stamp, wanted);
}
console.log(`Model ready in public/models/${MODEL.localId}`);
