"use client";
// Runs the background-removal worker and tracks its state:
// idle → running (phase, download bytes) → done | cancelled | error.
// Based on Dossier's useWorkerJob. Cancel = terminate the worker: the browser
// stops it immediately. The next run starts a fresh worker; the model then
// comes from the browser cache, not from the network.
//
// WebGPU fallback: if WebGPU loads but cannot run the model on this GPU, the
// job restarts once in a fresh worker on the CPU path (WASM), and that choice
// is remembered so later runs go straight to the CPU path.
import { useCallback, useEffect, useRef, useState } from "react";

const WEBGPU_FAILED_KEY = "clipped.webgpu-failed";

function webGpuFailedBefore() {
  try {
    return localStorage.getItem(WEBGPU_FAILED_KEY) === "1";
  } catch {
    return false;
  }
}

function rememberWebGpuFailed() {
  try {
    localStorage.setItem(WEBGPU_FAILED_KEY, "1");
  } catch {
    // storage blocked: the fallback still works for this run
  }
}

const createWorker = () =>
  new Worker(new URL("../../workers/remove-background.worker.js", import.meta.url), { type: "module" });

export function useRemoveBackground() {
  const workerRef = useRef(null);
  const [state, setState] = useState({ status: "idle" });

  const stopWorker = () => {
    workerRef.current?.terminate();
    workerRef.current = null;
  };

  // overrides: { device, dtype, sessionOptions, model } for testing other settings.
  const start = useCallback((file, { refine = true, overrides = {} } = {}) => {
    const startedAt = performance.now();

    const launch = (device, fellBack) => {
      stopWorker();
      const worker = createWorker();
      workerRef.current = worker;
      setState({ status: "running", phase: "load" });

      worker.onmessage = ({ data }) => {
        if (data.type === "progress") {
          setState((previous) => ({
            status: "running",
            phase: data.phase,
            // Keep the last download numbers while later phases run.
            loaded: data.loaded ?? previous.loaded,
            total: data.total ?? previous.total,
          }));
          return;
        }
        stopWorker();
        if (data.type === "done") {
          setState({ status: "done", ...data, fellBack, totalMs: Math.round(performance.now() - startedAt) });
        } else if (data.code === "webgpu" && device !== "wasm" && !overrides.device) {
          rememberWebGpuFailed();
          launch("wasm", true);
        } else {
          setState({ status: "error", code: data.code, message: data.message });
        }
      };
      worker.onerror = (event) => {
        stopWorker();
        setState({ status: "error", code: "unknown", message: event.message });
      };
      worker.postMessage({ type: "run", file, refine, device, dtype: overrides.dtype, sessionOptions: overrides.sessionOptions, model: overrides.model });
    };

    launch(overrides.device ?? (webGpuFailedBefore() ? "wasm" : undefined), false);
  }, []);

  const cancel = useCallback(() => {
    stopWorker();
    setState({ status: "cancelled" });
  }, []);

  // Leaving the page stops any running work.
  useEffect(() => () => stopWorker(), []);

  return { state, start, cancel };
}
