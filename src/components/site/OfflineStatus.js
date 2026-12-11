"use client";
// Footer line saying, honestly, whether Clipped works offline right now:
// the app is ready once the service worker is active, and the model once
// Transformers.js has saved it ("transformers-cache"), after the first image.
import { useEffect, useState } from "react";
import { Check, CloudOff } from "lucide-react";
import { MODELS } from "@/lib/model-config";

async function modelSaved() {
  try {
    const cache = await caches.open("transformers-cache");
    const keys = await cache.keys();
    return MODELS.some((model) => keys.some((request) => new URL(request.url).pathname.startsWith(`/models/${model.localId}/onnx/`)));
  } catch {
    return false;
  }
}

export default function OfflineStatus({ dict }) {
  const [ready, setReady] = useState(false);
  const [model, setModel] = useState(false);
  const [online, setOnline] = useState(true);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return undefined;
    let cancelled = false;
    navigator.serviceWorker.ready.then(async () => {
      const saved = await modelSaved();
      if (!cancelled) {
        setReady(true);
        setModel(saved);
      }
    });
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      cancelled = true;
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  return (
    <div className="contents">
      {ready && online && (
        <p className="flex items-center gap-2">
          <Check aria-hidden="true" className="size-4 shrink-0 text-cyan" strokeWidth={2.5} />
          {model ? dict.offlineReady : dict.offlineAfterFirst}
        </p>
      )}
      <div role="status" className="empty:hidden">
        {ready && !online && (
          <p className="flex items-center gap-2 font-medium text-ink">
            <CloudOff aria-hidden="true" className="size-4 shrink-0 text-brand" strokeWidth={2} />
            {dict.offline}
          </p>
        )}
      </div>
    </div>
  );
}
