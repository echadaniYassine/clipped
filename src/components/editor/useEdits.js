"use client";
// The refine brush: Restore paints the original photo back, Erase makes pixels
// transparent. Edits are kept as a list of strokes on top of the model's
// cut-out, so Undo/Redo and the Edge refine switch just replay the list onto a
// full-size canvas. `revision` changes whenever that canvas changes.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { stampsBetween } from "@/lib/brush";

function stampPath(points, size) {
  const r = size / 2;
  const path = new Path2D();
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const { x, y } of points) {
    path.moveTo(x + r, y);
    path.arc(x, y, r, 0, Math.PI * 2);
    minX = Math.min(minX, x - r);
    minY = Math.min(minY, y - r);
    maxX = Math.max(maxX, x + r);
    maxY = Math.max(maxY, y + r);
  }
  return { path, box: { x: Math.floor(minX), y: Math.floor(minY), w: Math.ceil(maxX - minX) + 2, h: Math.ceil(maxY - minY) + 2 } };
}

function paint(context, original, { mode, size }, points) {
  if (!points.length) return;
  const { path, box } = stampPath(points, size);
  context.save();
  if (mode === "erase") {
    context.globalCompositeOperation = "destination-out";
    context.fill(path);
  } else {
    // Only the stamped area: drawing the whole photo for every move would be slow.
    const x = Math.max(0, box.x);
    const y = Math.max(0, box.y);
    const w = Math.min(original.width - x, box.w);
    const h = Math.min(original.height - y, box.h);
    if (w > 0 && h > 0) {
      context.clip(path);
      context.drawImage(original, x, y, w, h, x, y, w, h);
    }
  }
  context.restore();
}

export function useEdits(layers, base) {
  // One full-size canvas per photo.
  const canvas = useMemo(() => (layers ? new OffscreenCanvas(layers.width, layers.height) : null), [layers]);
  const currentRef = useRef(null);
  const frameRef = useRef(0);
  // strokes: { mode, size, points }; count: how many are applied (the rest can
  // be redone). Kept per canvas, so a new photo starts with no strokes.
  const [history, setHistory] = useState({ canvas: null, strokes: [], count: 0 });
  const [revision, setRevision] = useState(0);
  const { strokes, count } = history.canvas === canvas ? history : { strokes: [], count: 0 };
  const total = strokes.length;

  const bump = useCallback(() => {
    if (frameRef.current) return;
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = 0;
      setRevision((value) => value + 1);
    });
  }, []);

  const replay = useCallback(
    (upTo) => {
      if (!canvas || !base || !layers) return;
      const context = canvas.getContext("2d");
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.drawImage(base, 0, 0);
      for (const stroke of strokes.slice(0, upTo)) paint(context, layers.original, stroke, stroke.points);
      bump();
    },
    [canvas, base, layers, strokes, bump]
  );

  // Free the old canvas when a new photo replaces it.
  useEffect(() => {
    return () => {
      if (canvas) {
        canvas.width = 0;
        canvas.height = 0;
      }
    };
  }, [canvas]);

  // Edge refine on/off (or a new photo): replay the strokes on the new base.
  useEffect(() => {
    replay(count);
  }, [base, canvas]); // eslint-disable-line react-hooks/exhaustive-deps

  const begin = useCallback(
    (point, mode, size) => {
      if (!canvas || !layers) return;
      currentRef.current = { mode, size, points: [point], last: point };
      paint(canvas.getContext("2d"), layers.original, currentRef.current, [point]);
      bump();
    },
    [canvas, layers, bump]
  );

  const extend = useCallback(
    (point) => {
      const stroke = currentRef.current;
      if (!stroke || !canvas) return;
      const points = stampsBetween(stroke.last, point, stroke.size);
      stroke.points.push(...points);
      stroke.last = point;
      paint(canvas.getContext("2d"), layers.original, stroke, points);
      bump();
    },
    [canvas, layers, bump]
  );

  const end = useCallback(() => {
    const stroke = currentRef.current;
    if (!stroke) return;
    currentRef.current = null;
    const { mode, size, points } = stroke;
    // A new stroke drops the strokes that were undone.
    const next = [...strokes.slice(0, count), { mode, size, points }];
    setHistory({ canvas, strokes: next, count: next.length });
  }, [canvas, strokes, count]);

  const undo = useCallback(() => {
    if (count === 0) return;
    setHistory({ canvas, strokes, count: count - 1 });
    replay(count - 1);
  }, [canvas, strokes, count, replay]);

  const redo = useCallback(() => {
    if (count >= total) return;
    const stroke = strokes[count];
    paint(canvas.getContext("2d"), layers.original, stroke, stroke.points);
    setHistory({ canvas, strokes, count: count + 1 });
    bump();
  }, [count, total, canvas, strokes, layers, bump]);

  useEffect(() => () => cancelAnimationFrame(frameRef.current), []);

  return {
    cutout: base ? canvas : null,
    revision,
    begin,
    extend,
    end,
    undo,
    redo,
    canUndo: count > 0,
    canRedo: count < total,
  };
}
