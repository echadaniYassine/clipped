// The background-removal model, chosen in milestone 1 (license first, quality second).
// BiRefNet_lite, ONNX export by onnx-community, MIT license.
// The revision is pinned so every visitor gets exactly the file that was benchmarked.
// The site does not load it from Hugging Face: scripts/prepare-model.mjs downloads
// this revision at build time, rewrites its graph for low-limit GPUs, and the
// result is served from our own domain at /models/<localId>/.
export const MODEL = {
  repo: "onnx-community/BiRefNet_lite-ONNX",
  revision: "de15b22ba131738a16dff04aab8bdf8dc32e3ac1",
  dtype: "fp16",
  // Fixed input size of this export: 1024×1024. The mask is scaled back to the photo's size.
  inputSize: 1024,
  // Folder under /models/ with the rewritten copy (scripts/split-wide-nodes.cjs).
  localId: "birefnet-lite",
};
