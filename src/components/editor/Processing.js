"use client";
// What you see while the background is being removed: the photo with a light
// band sweeping over it, and a card with the three steps, their progress and
// the time so far. The model download only happens on the first visit.
import { useEffect, useState } from "react";
import { Check, Circle, LoaderCircle } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { formatSize } from "@/lib/format-size";
import { t } from "@/lib/t";

const AFTER_MODEL = ["decode", "segment", "refine"];

function Step({ status, title, detail, children }) {
  return (
    <li className="flex gap-3">
      <span className="mt-0.5 shrink-0">
        {status === "done" ? (
          <span className="flex size-5 items-center justify-center rounded-full bg-cyan text-surface">
            <Check aria-hidden="true" className="size-3" strokeWidth={3} />
          </span>
        ) : status === "active" ? (
          <LoaderCircle aria-hidden="true" className="size-5 animate-spin text-brand motion-reduce:animate-none" />
        ) : (
          <Circle aria-hidden="true" className="size-5 text-line-strong" />
        )}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className={`text-[0.9375rem] font-medium ${status === "waiting" ? "text-muted" : "text-ink"}`}>{title}</span>
        {detail && <span className="text-[0.8125rem] text-muted">{detail}</span>}
        {children}
      </div>
    </li>
  );
}

export default function Processing({ state, previewUrl, dict, locale, onCancel }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const started = Date.now();
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 1000);
    return () => clearInterval(timer);
  }, []);

  const { phase, loaded, total } = state;
  const modelDone = AFTER_MODEL.includes(phase);
  const downloading = !modelDone && total > 0 && loaded < total;
  const percent = total ? Math.round((loaded / total) * 100) : 0;

  const steps = {
    model: modelDone ? "done" : "active",
    subject: phase === "refine" ? "done" : modelDone ? "active" : "waiting",
    edges: phase === "refine" ? "active" : "waiting",
  };
  const modelDetail = modelDone
    ? dict.stepModelDone
    : downloading
      ? t(dict.stepModelDownload, { loaded: formatSize(loaded, locale), total: formatSize(total, locale) })
      : dict.stepModelStart;
  const current = !modelDone ? dict.stepModel : phase === "refine" ? dict.stepEdges : dict.stepSubject;

  return (
    <div className="absolute inset-0 flex items-center justify-center overflow-hidden p-4 sm:p-6">
      {/* The photo, dimmed, with the scanning band. Decoration only. */}
      <div aria-hidden="true" className="checker absolute inset-0">
        {previewUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- a local object URL, not a site asset
          <img src={previewUrl} alt="" className="absolute inset-0 size-full object-contain" />
        )}
        <div className="absolute inset-0 bg-canvas/55" />
        <div className="absolute inset-x-0 h-1/4 animate-scan bg-linear-to-b from-transparent via-glow-cyan/35 to-transparent motion-reduce:hidden" />
      </div>

      <div className="relative flex w-full max-w-sm flex-col gap-5 rounded-2xl border border-line bg-surface/95 p-6 shadow-2xl shadow-black/20 backdrop-blur">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-lg font-semibold">{dict.processTitle}</h2>
          <span className="font-mono text-[0.8125rem] text-muted" aria-hidden="true">
            {t(dict.elapsed, { s: seconds })}
          </span>
        </div>
        <p role="status" className="sr-only">
          {current}
        </p>
        <ol className="flex flex-col gap-4">
          <Step status={steps.model} title={dict.stepModel} detail={modelDetail}>
            {downloading && (
              <div
                role="progressbar"
                aria-label={dict.stepModel}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={percent}
                className="h-1.5 overflow-hidden rounded-full bg-canvas"
              >
                <div className="h-full rounded-full bg-brand transition-[width]" style={{ width: `${percent}%` }} />
              </div>
            )}
          </Step>
          <Step status={steps.subject} title={dict.stepSubject} detail={steps.subject === "active" ? dict.stepSubjectHint : null} />
          <Step status={steps.edges} title={dict.stepEdges} />
        </ol>
        <button type="button" onClick={onCancel} className={buttonClass("ghost", "self-start")}>
          {dict.cancel}
        </button>
      </div>
    </div>
  );
}
