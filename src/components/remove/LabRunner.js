"use client";
// Milestone 2 test harness (English only, not translated on purpose: it is a
// developer page and goes away in milestone 3). Shows each phase, the
// download progress, timings, and the raw vs refined cut-out.
import { useEffect, useRef, useState } from "react";
import { useRemoveBackground } from "./useRemoveBackground";

function drawCutout(canvas, width, height, rgba) {
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d").putImageData(new ImageData(rgba, width, height), 0, 0);
}

// Test settings from the URL, e.g. /en/lab?device=wasm&dtype=fp32&arena=0&model=local
function readOverrides() {
  const params = new URLSearchParams(window.location.search);
  const overrides = {};
  if (params.get("device")) overrides.device = params.get("device");
  if (params.get("dtype")) overrides.dtype = params.get("dtype");
  if (params.get("model")) overrides.model = params.get("model");
  const sessionOptions = {};
  if (params.get("arena") === "0") Object.assign(sessionOptions, { enableCpuMemArena: false, enableMemPattern: false });
  if (params.get("log")) sessionOptions.logSeverityLevel = Number(params.get("log"));
  if (params.get("opt")) sessionOptions.graphOptimizationLevel = params.get("opt");
  if (Object.keys(sessionOptions).length) overrides.sessionOptions = sessionOptions;
  return overrides;
}

export default function LabRunner() {
  const { state, start, cancel } = useRemoveBackground();
  const [file, setFile] = useState(null);
  const [refine, setRefine] = useState(true);
  const rawRef = useRef(null);
  const refinedRef = useRef(null);

  useEffect(() => {
    if (state.status !== "done" || !file) return;
    const { width, height, alpha, refined } = state;
    // Raw cut-out = original pixels + raw mask, drawn from the file again.
    createImageBitmap(file).then((bitmap) => {
      const canvas = new OffscreenCanvas(width, height);
      const context = canvas.getContext("2d");
      context.drawImage(bitmap, 0, 0);
      bitmap.close();
      const image = context.getImageData(0, 0, width, height);
      for (let i = 0; i < alpha.length; i++) image.data[4 * i + 3] = alpha[i];
      drawCutout(rawRef.current, width, height, image.data);
      if (refined) drawCutout(refinedRef.current, width, height, refined);
    });
  }, [state, file]);

  const percent = state.total ? Math.round((state.loaded / state.total) * 100) : null;

  return (
    <div className="mt-6 flex flex-col gap-4">
      <input
        type="file"
        accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
        onChange={(event) => setFile(event.target.files?.[0] ?? null)}
      />
      <label className="flex items-center gap-2">
        <input type="checkbox" checked={refine} onChange={(event) => setRefine(event.target.checked)} />
        Edge refine
      </label>
      <div className="flex gap-3">
        <button
          type="button"
          disabled={!file || state.status === "running"}
          onClick={() => start(file, { refine, overrides: readOverrides() })}
          className="rounded-full bg-brand px-5 py-2 font-medium text-brand-ink disabled:opacity-50"
        >
          Remove background
        </button>
        <button
          type="button"
          disabled={state.status !== "running"}
          onClick={cancel}
          className="rounded-full border border-line-strong px-5 py-2 font-medium disabled:opacity-50"
        >
          Cancel
        </button>
      </div>
      <output data-testid="status" className="font-mono text-sm">
        {state.status}
        {state.phase ? ` · ${state.phase}` : ""}
        {percent !== null && state.status === "running" ? ` · ${percent}% of ${Math.round(state.total / 1e6)} MB` : ""}
        {state.status === "done"
          ? ` · ${state.width}×${state.height} · ${state.device}${state.fellBack ? " (after WebGPU failed)" : ""} · ${JSON.stringify(state.timings)} · total ${state.totalMs} ms`
          : ""}
        {state.status === "error" ? ` · ${state.code} · ${state.message}` : ""}
      </output>
      <div className="grid gap-4 sm:grid-cols-2">
        <figure>
          <figcaption className="text-sm text-muted">Raw</figcaption>
          <canvas ref={rawRef} className="h-auto w-full bg-check-b" />
        </figure>
        <figure>
          <figcaption className="text-sm text-muted">Edge refine</figcaption>
          <canvas ref={refinedRef} className="h-auto w-full bg-check-b" />
        </figure>
      </div>
    </div>
  );
}
