"use client";
// The editor, from the Figma "Editor — Desktop/Mobile" frames.
// Flow: the image chosen on Home arrives in memory → the worker removes the
// background (progress, Cancel) → the result shows with the settings panel.
// The refine brush edits the cut-out (see useEdits.js), with undo and redo.
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Brush, ChevronLeft, CircleDashed, Columns2, Download, Grid2x2, Info, Redo2, Undo2 } from "lucide-react";
import { useRemoveBackground } from "@/components/remove/useRemoveBackground";
import { useLayers } from "@/components/editor/useLayers";
import { useEdits } from "@/components/editor/useEdits";
import { BRUSH_DEFAULT, stepSize } from "@/lib/brush";
import { downloadBlob, exportName, FORMATS, useExport } from "@/components/editor/useExport";
import EditorStage from "@/components/editor/EditorStage";
import EditorPanel from "@/components/editor/EditorPanel";
import DropZone from "@/components/home/DropZone";
import LogoMark from "@/components/ui/LogoMark";
import { buttonClass, iconButtonClass } from "@/components/ui/button";
import { getPendingFile } from "@/lib/pending-file";
import { isHeic } from "@/lib/heic-file";
import { formatSize } from "@/lib/format-size";
import { t } from "@/lib/t";

const TABS = [
  { id: "compare", Icon: Columns2, key: "tabCompare" },
  { id: "refine", Icon: Brush, key: "tabRefine" },
  { id: "edges", Icon: CircleDashed, key: "tabEdges" },
  { id: "background", Icon: Grid2x2, key: "tabBackground" },
  { id: "export", Icon: Download, key: "tabExport" },
];

const PHASES = { load: "phaseLoad", decode: "phaseDecode", segment: "phaseSegment", refine: "phaseRefine" };

export default function Editor({ locale, dict, homeDict }) {
  const [file] = useState(getPendingFile);
  const { state, start, cancel } = useRemoveBackground();
  const [settings, setSettings] = useState({
    view: "compare",
    edgeRefine: true,
    background: { kind: "transparent" },
    format: "png",
    longSide: null,
  });
  const [tab, setTab] = useState("compare");
  const [brush, setBrush] = useState({ mode: "restore", size: BRUSH_DEFAULT });
  const downloadRef = useRef(null);
  const update = (patch) => setSettings((previous) => ({ ...previous, ...patch }));

  useEffect(() => {
    if (file) start(file, { refine: true });
  }, [file, start]);

  const result = state.status === "done" ? state : null;
  const layers = useLayers(result);
  const base = layers ? (settings.edgeRefine && layers.refined ? layers.refined : layers.raw) : null;
  const edits = useEdits(layers, base);
  const { cutout, revision } = edits;
  const exported = useExport({ layers, cutout, revision, background: settings.background, format: settings.format, longSide: settings.longSide });

  // Shortcuts: Ctrl/Cmd+Z undo, Ctrl/Cmd+Shift+Z or Ctrl+Y redo, [ and ] brush size.
  // Not while typing in a field, where the keys keep their usual meaning.
  useEffect(() => {
    function onKey(event) {
      if (!layers || event.target.closest?.("input[type=text], textarea, [contenteditable]")) return;
      const key = event.key.toLowerCase();
      if ((event.ctrlKey || event.metaKey) && (key === "z" || key === "y")) {
        event.preventDefault();
        if (key === "y" || event.shiftKey) edits.redo();
        else edits.undo();
      } else if (!event.ctrlKey && !event.metaKey && !event.altKey && (event.key === "[" || event.key === "]")) {
        setBrush((previous) => ({ ...previous, size: stepSize(previous.size, event.key === "]" ? 1 : -1) }));
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [layers, edits]);

  // A quick preview of the photo behind the progress card (not for HEIC,
  // which browsers can't show directly).
  const previewUrl = useMemo(() => (file && !isHeic(file) ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => previewUrl && URL.revokeObjectURL(previewUrl), [previewUrl]);

  if (!file) {
    return (
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 px-5 py-12">
        <Link href={`/${locale}`} className="flex w-fit items-center gap-2 rounded-lg font-medium text-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-brand">
          <ChevronLeft aria-hidden="true" className="size-5" />
          {dict.back}
        </Link>
        <h1 className="text-2xl font-semibold">{dict.noFile}</h1>
        <DropZone locale={locale} dict={homeDict} />
      </main>
    );
  }

  const percent = state.total ? Math.round((state.loaded / state.total) * 100) : null;
  const phaseText =
    state.phase === "download" && state.total
      ? t(dict.phaseDownload, { loaded: formatSize(state.loaded, locale), total: formatSize(state.total, locale) })
      : dict[PHASES[state.phase] ?? "phaseLoad"];

  function onExport() {
    setTab("export");
    // On desktop the export section is always visible: move focus to Download.
    requestAnimationFrame(() => downloadRef.current?.focus());
  }

  function onDownload() {
    if (exported) downloadBlob(exported.blob, exportName(file.name, FORMATS[settings.format].ext));
  }

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex items-center gap-2 border-b border-line bg-surface px-3 py-2.5 lg:gap-4 lg:px-6 lg:py-3.5">
        <Link href={`/${locale}`} aria-label={dict.back} className={iconButtonClass}>
          <ChevronLeft aria-hidden="true" className="size-5" />
        </Link>
        <LogoMark className="hidden size-6 rounded-[0.4375rem] lg:block" />
        <div className="flex min-w-0 flex-1 flex-col">
          <h1 className="truncate text-sm leading-5 font-semibold lg:text-[0.9375rem] lg:leading-[1.375rem]">{file.name}</h1>
          <p className="font-mono text-xs leading-[1.0625rem] text-muted lg:text-[0.8125rem] lg:leading-[1.1875rem]">
            {result ? `${result.width} × ${result.height}` : ""}
            <span className="max-lg:hidden">{result ? " · " : ""}{formatSize(file.size, locale)}</span>
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" disabled={!edits.canUndo} onClick={edits.undo} aria-label={dict.undo} title={dict.undo} className={iconButtonClass}>
            <Undo2 aria-hidden="true" className="size-5" />
          </button>
          <button type="button" disabled={!edits.canRedo} onClick={edits.redo} aria-label={dict.redo} title={dict.redo} className={iconButtonClass}>
            <Redo2 aria-hidden="true" className="size-5" />
          </button>
        </div>
        <span aria-hidden="true" className="hidden h-px w-2 lg:block" />
        <button type="button" disabled={!layers} onClick={onExport} className={buttonClass("primary", "max-lg:min-h-10 max-lg:px-4 max-lg:py-2.5")}>
          {dict.export}
        </button>
      </header>

      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <EditorStage
          layers={layers}
          view={settings.view}
          cutout={cutout}
          revision={revision}
          background={settings.background}
          brush={{ ...brush, begin: (point) => edits.begin(point, brush.mode, brush.size), extend: edits.extend, end: edits.end }}
          dict={dict}
        >
          {!layers && (
            <div className="absolute inset-0 flex items-center justify-center p-6">
              {previewUrl && (
                // eslint-disable-next-line @next/next/no-img-element -- a local object URL, not a site asset
                <img src={previewUrl} alt="" className="absolute inset-0 size-full object-contain opacity-40" />
              )}
              <div className="relative flex w-full max-w-sm flex-col gap-4 rounded-2xl border border-line bg-surface p-6 shadow-xl shadow-black/10">
                {state.status === "running" && (
                  <>
                    <p role="status" className="font-medium">
                      {phaseText}
                    </p>
                    <div
                      role="progressbar"
                      aria-label={phaseText}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={state.phase === "download" ? (percent ?? undefined) : undefined}
                      className="h-2 overflow-hidden rounded-full bg-canvas"
                    >
                      <div
                        className={`h-full rounded-full bg-brand ${state.phase === "download" && percent !== null ? "" : "w-1/3 animate-pulse"}`}
                        style={state.phase === "download" && percent !== null ? { width: `${percent}%` } : undefined}
                      />
                    </div>
                    <button type="button" onClick={cancel} className={buttonClass("ghost", "self-start")}>
                      {dict.cancel}
                    </button>
                  </>
                )}
                {(state.status === "cancelled" || state.status === "error") && (
                  <>
                    <p role="alert" className="font-medium">
                      {state.status === "cancelled" ? dict.cancelled : state.code === "decode" ? dict.errorDecode : dict.error}
                    </p>
                    <div className="flex flex-wrap gap-3">
                      <button type="button" onClick={() => start(file, { refine: true })} className={buttonClass("primary")}>
                        {dict.retry}
                      </button>
                      <Link href={`/${locale}`} className={buttonClass("ghost")}>
                        {dict.back}
                      </Link>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </EditorStage>

        {layers && (
          <aside aria-label={dict.settings} className="flex flex-col border-line bg-surface max-lg:rounded-t-[1.25rem] max-lg:border-t lg:w-[23.75rem] lg:overflow-y-auto lg:border-s">
            {result?.device === "wasm" && (
              <p role="note" className={`m-3 flex gap-2 rounded-xl bg-coral-soft p-3 text-[0.8125rem] text-ink lg:m-6 lg:mb-0 ${tab === "edges" ? "" : "max-lg:hidden"}`}>
                <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-coral" />
                {dict.cpuNotice}
              </p>
            )}
            <div className="flex flex-col gap-7 px-5 pt-3 pb-4 lg:p-6">
              <EditorPanel
                dict={dict}
                locale={locale}
                tab={tab}
                settings={settings}
                update={update}
                brush={brush}
                setBrush={setBrush}
                hasRefined={Boolean(layers.refined)}
                layers={layers}
                exported={exported}
                onDownload={onDownload}
                downloadRef={downloadRef}
              />
            </div>
            <nav aria-label={dict.settings} className="flex border-t border-line px-2 pt-2 pb-6 lg:hidden">
              {TABS.map(({ id, Icon, key }) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={tab === id}
                  onClick={() => {
                    setTab(id);
                    if (id === "refine" && settings.view === "compare") update({ view: "result" });
                  }}
                  className={`flex flex-1 flex-col items-center gap-1 rounded-xl px-1.5 py-2 text-xs font-medium focus-visible:outline-2 focus-visible:outline-brand ${
                    tab === id ? "bg-brand-soft text-brand" : "text-muted"
                  }`}
                >
                  <Icon aria-hidden="true" className="size-[1.375rem]" />
                  {dict[key]}
                </button>
              ))}
            </nav>
          </aside>
        )}
      </div>
    </div>
  );
}
