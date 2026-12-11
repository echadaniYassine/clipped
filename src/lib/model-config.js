// The background-removal model, chosen in milestone 1 (license first, quality second).
// BiRefNet_lite, ONNX export by onnx-community, MIT license.
// The revision is pinned so every visitor gets exactly the file that was benchmarked.
export const MODEL = {
  repo: "onnx-community/BiRefNet_lite-ONNX",
  revision: "de15b22ba131738a16dff04aab8bdf8dc32e3ac1",
  dtype: "fp16",
  // Fixed input size of this export: 1024×1024. The mask is scaled back to the photo's size.
  inputSize: 1024,
  // Folder name under /models/ of the copy with the wide Concat nodes split
  // (scripts/split-wide-concats.cjs), for GPUs with low WebGPU limits.
  localId: "birefnet-lite-webgpu",
};
