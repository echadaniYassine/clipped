"use client";
// The image area: the result on the checkerboard (or on the chosen background),
// the before/after compare slider, the mask view, and zoom.
// Canvases are drawn at most PREVIEW_MAX px on the long side; the export is
// drawn separately at full size with the same drawComposite().
import { useEffect, useRef, useState } from "react";
import { ChevronsLeftRight, Minus, Plus } from "lucide-react";
import { drawComposite, fitLongSide } from "@/lib/compose";
import { iconButtonClass } from "@/components/ui/button";
import { t } from "@/lib/t";

const PREVIEW_MAX = 2048;
const ZOOM_STEP = 1.25;
const ZOOM_MAX = 4;

// brush: { mode, size, begin(point), extend(point), end() } — painting works in
// the Result and Mask views; in Compare the drag moves the slider instead.
export default function EditorStage({ layers, view, cutout, revision, background, brush, dict, children }) {
  const viewportRef = useRef(null);
  const beforeRef = useRef(null);
  const afterRef = useRef(null);
  const maskRef = useRef(null);
  const [split, setSplit] = useState(50);
  const [zoom, setZoom] = useState(null); // null = fit
  const [box, setBox] = useState(null);
  const [cursor, setCursor] = useState(null); // brush outline position, in display px
  const painting = useRef(false);

  const preview = layers ? fitLongSide(layers.width, layers.height, PREVIEW_MAX) : null;

  // Track the visible area to compute the "fit" zoom.
  useEffect(() => {
    const element = viewportRef.current;
    if (!element) return undefined;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setBox({ width, height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // Draw the original once per image.
  useEffect(() => {
    const canvas = beforeRef.current;
    if (!layers || !preview || !canvas) return;
    canvas.width = preview.width;
    canvas.height = preview.height;
    canvas.getContext("2d").drawImage(layers.original, 0, 0, preview.width, preview.height);
  }, [layers, preview?.width, preview?.height]); // eslint-disable-line react-hooks/exhaustive-deps

  // The mask view: the cut-out's transparency in grey (white = kept), so brush
  // edits show here too. Drawn only while the Mask view is open.
  useEffect(() => {
    const canvas = maskRef.current;
    if (view !== "mask" || !preview || !canvas || !cutout) return;
    canvas.width = preview.width;
    canvas.height = preview.height;
    const context = canvas.getContext("2d");
    context.fillStyle = "#000";
    context.fillRect(0, 0, preview.width, preview.height);
    context.filter = "brightness(0) invert(1)";
    context.drawImage(cutout, 0, 0, preview.width, preview.height);
    context.filter = "none";
  }, [view, cutout, revision, preview?.width, preview?.height]); // eslint-disable-line react-hooks/exhaustive-deps

  // Redraw the result whenever the cut-out or the background changes.
  useEffect(() => {
    const canvas = afterRef.current;
    if (!layers || !preview || !canvas || !cutout) return;
    canvas.width = preview.width;
    canvas.height = preview.height;
    drawComposite(canvas.getContext("2d"), preview.width, preview.height, {
      cutout,
      original: layers.original,
      background,
    });
  }, [layers, cutout, revision, background, preview?.width, preview?.height]); // eslint-disable-line react-hooks/exhaustive-deps

  const fit = layers && box ? Math.min(box.width / layers.width, box.height / layers.height, 1) : 1;
  const scale = zoom ?? fit;
  const size = layers ? { width: Math.round(layers.width * scale), height: Math.round(layers.height * scale) } : null;
  const percent = Math.max(1, Math.round(scale * 100));

  const canPaint = brush && view !== "compare";
  // Pointer position → image pixels.
  const toImage = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return { x: ((event.clientX - rect.left) / rect.width) * layers.width, y: ((event.clientY - rect.top) / rect.height) * layers.height };
  };
  const track = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    setCursor({ x: event.clientX - rect.left, y: event.clientY - rect.top });
  };
  const brushHandlers = canPaint
    ? {
        onPointerDown(event) {
          if (event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          painting.current = true;
          track(event);
          brush.begin(toImage(event));
        },
        onPointerMove(event) {
          track(event);
          if (painting.current) brush.extend(toImage(event));
        },
        onPointerUp(event) {
          if (!painting.current) return;
          painting.current = false;
          // The last move event may come before the pointer's final position.
          brush.extend(toImage(event));
          brush.end();
        },
        onPointerCancel() {
          if (!painting.current) return;
          painting.current = false;
          brush.end();
        },
        onPointerLeave(event) {
          if (event.pointerType === "mouse" && !painting.current) setCursor(null);
        },
      }
    : {};

  const zoomBy = (factor) => setZoom(Math.min(ZOOM_MAX, Math.max(fit / 2, scale * factor)));

  return (
    <main className="flex min-h-0 min-w-0 flex-1 flex-col items-center gap-4 p-3 lg:px-8 lg:pt-8 lg:pb-6">
      <section
        aria-label={dict.canvasLabel}
        className="relative w-full min-h-0 flex-1 overflow-hidden rounded-2xl border border-line bg-surface"
      >
        {/* Focusable so the zoomed image can be scrolled with the arrow keys. */}
        <div
          ref={viewportRef}
          tabIndex={0}
          className="absolute inset-3 overflow-auto rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand lg:inset-6"
        >
          {layers && size && (
            <div
              className="relative mx-auto my-auto"
              style={{ width: size.width, height: size.height, marginTop: Math.max(0, ((box?.height ?? 0) - size.height) / 2) }}
            >
              <div className={`absolute inset-0 ${background.kind === "transparent" ? "checker" : ""}`} />
              <canvas ref={afterRef} className="absolute inset-0 size-full" hidden={view === "mask"} />
              <canvas ref={maskRef} className="absolute inset-0 size-full" hidden={view !== "mask"} />
              {canPaint && (
                <div
                  role="img"
                  aria-label={t(dict.brushArea, { mode: (brush.mode === "erase" ? dict.erase : dict.restore).toLowerCase() })}
                  className="absolute inset-0 cursor-none touch-none"
                  {...brushHandlers}
                >
                  {cursor && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute rounded-full border-2 border-glow-coral shadow-[0_0_0_1px] shadow-black/40"
                      style={{
                        left: cursor.x,
                        top: cursor.y,
                        width: brush.size * scale,
                        height: brush.size * scale,
                        transform: "translate(-50%, -50%)",
                      }}
                    />
                  )}
                </div>
              )}
              <canvas
                ref={beforeRef}
                aria-hidden="true"
                className="absolute inset-0 size-full"
                hidden={view !== "compare"}
                style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
              />
              {view === "compare" && (
                <>
                  <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 w-[3px] -translate-x-1/2 bg-surface" style={{ left: `${split}%` }} />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 flex size-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-line-strong bg-surface text-ink"
                    style={{ left: `${split}%` }}
                  >
                    <ChevronsLeftRight className="size-5" />
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={split}
                    onChange={(event) => setSplit(Number(event.target.value))}
                    aria-label={dict.compareLabel}
                    aria-valuetext={`${dict.before} ${split}% · ${dict.after} ${100 - split}%`}
                    className="peer absolute inset-0 size-full cursor-ew-resize appearance-none bg-transparent opacity-0"
                  />
                  <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-sm peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand" />
                </>
              )}
            </div>
          )}
        </div>
        {children}
      </section>
      {layers && (
        <div className="flex items-center gap-1 rounded-full border border-line bg-surface p-1.5">
          <button type="button" className={`${iconButtonClass} border-transparent`} onClick={() => zoomBy(1 / ZOOM_STEP)} aria-label={dict.zoomOut}>
            <Minus aria-hidden="true" className="size-5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(null)}
            className="min-h-11 rounded-full px-2 font-mono text-[0.8125rem] text-ink hover:bg-canvas focus-visible:outline-2 focus-visible:outline-brand"
          >
            {zoom === null ? `${dict.fit} · ${percent}%` : `${percent}%`}
          </button>
          <button type="button" className={`${iconButtonClass} border-transparent`} onClick={() => zoomBy(ZOOM_STEP)} aria-label={dict.zoomIn}>
            <Plus aria-hidden="true" className="size-5" />
          </button>
        </div>
      )}
    </main>
  );
}
