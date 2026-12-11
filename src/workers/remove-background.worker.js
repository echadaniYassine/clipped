// Web Worker: one photo in, its cut-out mask out. Everything runs in this
// browser; the photo is never uploaded.
//
// Messages in:  { type: "run", file, refine, device? }  (device "wasm" forces the CPU path)
// Messages out: { type: "progress", phase, loaded?, total? }
//               { type: "done", width, height, original, alpha, refined, device, timings }
//               (original: the decoded photo as RGBA, so the page never decodes it twice
//               and HEIC works everywhere)
//               { type: "error", code, message }  (code "webgpu": WebGPU could not run
//               the model on this GPU; the page restarts the job with device "wasm")
// Phases: "download" (model files, with bytes), "load" (model into memory),
// "decode", "segment" (the model), "refine" (Edge refine).
//
// Cancel = the page calls worker.terminate(): the browser stops this worker
// at once, wherever it is. The downloaded model stays in the browser cache.
import { env, pipeline, RawImage } from "@huggingface/transformers";
import { MODEL, MODEL_CPU } from "../lib/model-config";
import { refineEdges } from "../lib/refine/edge-refine";
import { toBitmap } from "./lib/heic";

// Model files come from our own site (/models/, prepared at build time by
// scripts/prepare-model.mjs), never from the Hugging Face Hub, and are kept in
// the browser's Cache Storage, so the second visit needs no download.
env.allowLocalModels = true;
env.allowRemoteModels = false;
env.localModelPath = "/models/";
env.useBrowserCache = true;

// Serve onnxruntime's WebAssembly runtime from our own site (see
// scripts/copy-ort-assets.mjs) instead of cdn.jsdelivr.net.
const ua = self.navigator.userAgent;
const safariMajor = /Version\/(\d+).*Safari/.test(ua) && !/Chrome|Chromium|Edg/.test(ua) ? Number(ua.match(/Version\/(\d+)/)[1]) : null;
const hasWebGpu = Boolean(self.navigator.gpu);
const ortBuild = safariMajor !== null && safariMajor < 26 && !hasWebGpu ? "ort-wasm-simd-threaded" : "ort-wasm-simd-threaded.asyncify";
env.backends.onnx.wasm.wasmPaths = {
  mjs: new URL(`/ort/${ortBuild}.mjs`, self.location.origin).href,
  wasm: new URL(`/ort/${ortBuild}.wasm`, self.location.origin).href,
};

const post = (message, transfer) => self.postMessage(message, transfer ?? []);

// WebGPU when the browser has a usable adapter, otherwise WebAssembly on the CPU.
async function pickDevice() {
  try {
    if (hasWebGpu && (await self.navigator.gpu.requestAdapter())) return "webgpu";
  } catch {
    // no adapter: fall through
  }
  return "wasm";
}

let segmenterPromise = null;
let device = null;
function loadSegmenter(forced, { dtype, sessionOptions } = {}) {
  segmenterPromise ??= (async () => {
    device = forced ?? (await pickDevice());
    // WebGPU runs the 1024 px model; the CPU path needs the 512 px one (memory).
    const model = device === "webgpu" ? MODEL : MODEL_CPU;
    return pipeline("background-removal", model.localId, {
      local_files_only: true,
      dtype: dtype ?? model.dtype,
      device,
      ...(sessionOptions ? { session_options: sessionOptions } : {}),
      progress_callback: (info) => {
        if (info.status === "progress_total") {
          post({ type: "progress", phase: "download", loaded: info.loaded, total: info.total });
        } else if (info.status === "ready") {
          post({ type: "progress", phase: "load" });
        }
      },
    });
  })();
  return segmenterPromise;
}

async function decode(file) {
  const bitmap = await toBitmap(file);
  const { width, height } = bitmap;
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(bitmap, 0, 0);
  bitmap.close();
  const { data } = context.getImageData(0, 0, width, height);
  canvas.width = 0;
  canvas.height = 0;
  return { data, width, height };
}

// dtype / sessionOptions: optional overrides, used by the lab page to test
// other settings (for example fp32, or a smaller memory arena).
async function run({ file, refine, device: forced, dtype, sessionOptions }) {
  const timings = {};
  let t = performance.now();
  const lap = (name) => {
    const now = performance.now();
    timings[name] = Math.round(now - t);
    t = now;
  };

  post({ type: "progress", phase: "load" });
  const segment = await loadSegmenter(forced, { dtype, sessionOptions });
  lap("load");

  post({ type: "progress", phase: "decode" });
  let decoded;
  try {
    decoded = await decode(file);
  } catch (error) {
    throw Object.assign(error instanceof Error ? error : new Error(String(error)), { code: "decode" });
  }
  const { data, width, height } = decoded;
  lap("decode");

  post({ type: "progress", phase: "segment" });
  // The pipeline resizes to 1024×1024, runs the model, and scales the mask
  // back to the photo's size. Its output is the photo with the mask as alpha.
  const image = new RawImage(data, width, height, 4);
  let result;
  try {
    result = await segment(image);
  } catch (error) {
    // WebGPU can load and still fail at run time on some GPUs (for example
    // "too many storage buffers in shader" when the GPU's limits are low).
    // A fresh worker on the CPU path is the reliable retry.
    if (device === "webgpu") throw Object.assign(error, { code: "webgpu" });
    throw error;
  }
  const alpha = new Uint8Array(width * height);
  for (let i = 0; i < alpha.length; i++) alpha[i] = result.data[4 * i + 3];
  lap("segment");

  let refined = null;
  if (refine) {
    post({ type: "progress", phase: "refine" });
    refined = refineEdges(data, alpha, width, height);
    lap("refine");
  }

  post(
    { type: "done", width, height, original: data, alpha, refined, device, timings },
    [data.buffer, alpha.buffer, ...(refined ? [refined.buffer] : [])]
  );
}

self.onmessage = async ({ data }) => {
  if (data?.type !== "run") return;
  try {
    await run(data);
  } catch (error) {
    const code = error?.code ?? (/memory|allocation/i.test(String(error?.message)) ? "memory" : "unknown");
    post({ type: "error", code, message: String(error?.message ?? error) });
  }
};
