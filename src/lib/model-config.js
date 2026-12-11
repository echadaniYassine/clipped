// The background-removal models, chosen in milestones 1 and 2 (license first, quality second).
// Revisions are pinned and files are checked by SHA-256, so every visitor gets exactly
// the files that were tested. The site does not load them from Hugging Face:
// scripts/prepare-model.mjs downloads them at build time, rewrites their graphs
// (scripts/split-wide-nodes.cjs) and the results are served from our own domain
// at /models/<localId>/.

// GPU (WebGPU) path: BiRefNet_lite, ONNX export by onnx-community, MIT license.
export const MODEL = {
  repo: "onnx-community/BiRefNet_lite-ONNX",
  revision: "de15b22ba131738a16dff04aab8bdf8dc32e3ac1",
  dtype: "fp16",
  // Fixed input size of this export: 1024×1024. The mask is scaled back to the photo's size.
  inputSize: 1024,
  localId: "birefnet-lite",
  files: {
    "config.json": "50acd2d700ee3d5facdcf3aab2312bb586372726dce8bdd5741bdae0ca6eb84f",
    "preprocessor_config.json": "447d9ccb2c4129ab0ca045fc293e7d79dbc45e293ac1e94818d865db77f65a54",
    "onnx/model_fp16.onnx": "d39b897ceb16ae654c1731f3dba0cf9b368d9cae74b5a57459b455cc8bfec402",
  },
};

// CPU (WASM) path, used when WebGPU is missing or fails: the same BiRefNet_lite
// weights exported at 512×512 by Studio Ludens (MIT license, base model
// ZhengPeng7/BiRefNet_lite). At 1024 the CPU path runs out of WebAssembly memory.
export const MODEL_CPU = {
  repo: "studioludens/birefnet-lite-512",
  revision: "962e67969ec6acec9c19fab76acee4f5e22e990c",
  dtype: "fp16",
  inputSize: 512,
  localId: "birefnet-lite-512",
  files: {
    "config.json": "561965f7aa366c48b95ab1c24220d59a718df4025c2ecb359dd5736ceb49e912",
    "preprocessor_config.json": "a79663b311d8404dfb329f7b45bc9f970a0c155aeedae8ac15b6b77d76789613",
    "onnx/model_fp16.onnx": "eff9216bb2f9d3f023d9c2b7196845a7485739ab1f231593633e4d2344ffc516",
  },
};

export const MODELS = [MODEL, MODEL_CPU];
