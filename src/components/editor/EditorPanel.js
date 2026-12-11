"use client";
// The settings panel from the Figma Editor frame: View, Edges, Background, Export.
// On desktop all sections show in a side panel. On phones one section shows at
// a time in a bottom sheet, picked with the bottom toolbar (see Editor.js).
import { useId, useRef } from "react";
import { Eraser, ImagePlus, Pencil } from "lucide-react";
import Segmented from "@/components/ui/Segmented";
import Switch from "@/components/ui/Switch";
import { buttonClass } from "@/components/ui/button";
import { BACKGROUND_COLORS } from "@/lib/backgrounds";
import { formatSize } from "@/lib/format-size";
import { t } from "@/lib/t";
import { IMAGE_ACCEPT } from "@/lib/image-file";
import { FORMATS } from "@/components/editor/useExport";
import { BRUSH_MAX, BRUSH_MIN } from "@/lib/brush";

const LONG_SIDES = [null, 2048, 1024];

function Section({ id, title, tab, active, children }) {
  return (
    <section aria-labelledby={id} className={`flex flex-col gap-3 ${tab === active ? "" : "max-lg:hidden"}`}>
      <h2 id={id} className="text-xs font-semibold tracking-[0.06em] text-muted uppercase">
        {title}
      </h2>
      {children}
    </section>
  );
}

export default function EditorPanel({ dict, locale, tab, settings, update, brush, setBrush, hasRefined, layers, exported, onDownload, downloadRef }) {
  const ids = {
    view: useId(),
    brush: useId(),
    brushHint: useId(),
    brushSize: useId(),
    edges: useId(),
    bg: useId(),
    export: useId(),
    refine: useId(),
    refineHint: useId(),
  };
  const fileRef = useRef(null);
  const { view, edgeRefine, background, format, longSide } = settings;

  const swatches = [
    { id: "transparent", label: dict.bgTransparent, value: { kind: "transparent" }, className: "checker" },
    ...BACKGROUND_COLORS.map(({ id, color }) => ({
      id,
      label: dict[`bg${id[0].toUpperCase()}${id.slice(1)}`],
      value: { kind: "color", color },
      style: { backgroundColor: color },
    })),
    { id: "blur", label: dict.bgBlur, value: { kind: "blur" }, className: "checker", blur: true },
  ];
  const selected = background.kind === "color" ? BACKGROUND_COLORS.find((c) => c.color === background.color)?.id : background.kind;
  const selectedLabel = background.kind === "image" ? dict.bgImage : swatches.find((s) => s.id === selected)?.label;

  const sizes = LONG_SIDES.filter((max) => !max || (layers && Math.max(layers.width, layers.height) > max));
  const target = exported ?? null;

  return (
    <>
      <Section id={ids.view} title={dict.view} tab="compare" active={tab}>
        <Segmented
          label={dict.view}
          name="view"
          value={view}
          onChange={(value) => update({ view: value })}
          options={[
            { value: "compare", label: dict.viewCompare },
            { value: "result", label: dict.viewResult },
            { value: "mask", label: dict.viewMask },
          ]}
        />
      </Section>

      <Section id={ids.brush} title={dict.refine} tab="refine" active={tab}>
        <Segmented
          label={dict.refine}
          name="brush"
          value={brush.mode}
          onChange={(mode) => {
            setBrush({ ...brush, mode });
            // Painting happens in the Result or Mask view.
            if (settings.view === "compare") update({ view: "result" });
          }}
          options={[
            { value: "restore", label: dict.restore, icon: Pencil },
            { value: "erase", label: dict.erase, icon: Eraser },
          ]}
        />
        <div className="flex items-center gap-3">
          <label htmlFor={ids.brushSize} className="text-sm font-medium text-muted">
            {dict.brushSize}
          </label>
          <input
            id={ids.brushSize}
            type="range"
            min={BRUSH_MIN}
            max={BRUSH_MAX}
            value={brush.size}
            onChange={(event) => setBrush({ ...brush, size: Number(event.target.value) })}
            aria-describedby={ids.brushHint}
            className="h-1.5 min-w-0 flex-1 cursor-pointer accent-brand"
          />
          <span className="w-14 text-end font-mono text-[0.8125rem] text-ink">{brush.size} px</span>
        </div>
        <p id={ids.brushHint} className="text-[0.8125rem] text-muted">
          {dict.refineHint}
        </p>
      </Section>

      <Section id={ids.edges} title={dict.edges} tab="edges" active={tab}>
        <div className="flex items-center gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <span id={ids.refine} className="text-[0.9375rem] font-medium">
              {dict.edgeRefine}
            </span>
            <span id={ids.refineHint} className="text-[0.8125rem] text-muted">
              {dict.edgeRefineHint}
            </span>
          </div>
          <Switch
            checked={edgeRefine && hasRefined}
            disabled={!hasRefined}
            onChange={(value) => update({ edgeRefine: value })}
            labelledBy={ids.refine}
            describedBy={ids.refineHint}
          />
        </div>
      </Section>

      <Section id={ids.bg} title={dict.background} tab="background" active={tab}>
        {/* Native radios (one tab stop, arrow keys) for the ready-made backgrounds,
            then a button that opens a file for your own image. */}
        <div role="group" aria-labelledby={ids.bg} className="grid grid-cols-7 gap-1.5 max-lg:max-w-[20.625rem]">
          {swatches.map((swatch) => {
            const active = swatch.id === selected;
            return (
              <label
                key={swatch.id}
                title={swatch.label}
                style={swatch.style}
                className={`relative aspect-square w-full max-w-[2.625rem] cursor-pointer overflow-hidden rounded-xl has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand ${swatch.className ?? ""} ${
                  active ? "border-2 border-brand" : "border border-line"
                }`}
              >
                <input
                  type="radio"
                  name="background"
                  value={swatch.id}
                  checked={active}
                  onChange={() => update({ background: swatch.value })}
                  aria-label={swatch.label}
                  className="sr-only"
                />
                {swatch.blur && <span aria-hidden="true" className="absolute inset-1.5 rounded-full bg-glow-coral blur-[3px]" />}
              </label>
            );
          })}
          <button
            type="button"
            aria-pressed={background.kind === "image"}
            aria-label={background.kind === "image" ? dict.bgImageChange : dict.bgImage}
            title={dict.bgImage}
            onClick={() => fileRef.current?.click()}
            className={`flex aspect-square w-full max-w-[2.625rem] items-center justify-center overflow-hidden rounded-xl bg-canvas text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${
              background.kind === "image" ? "border-2 border-brand" : "border border-line"
            }`}
          >
            <ImagePlus aria-hidden="true" className="size-5" />
          </button>
          <input
            ref={fileRef}
            type="file"
            accept={IMAGE_ACCEPT}
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={async (event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) return;
              try {
                const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
                update({ background: { kind: "image", bitmap, id: Date.now() } });
              } catch {
                // Not decodable here (for example HEIC as a background): keep the current one.
              }
            }}
          />
        </div>
        <p className="text-[0.8125rem] text-muted" aria-live="polite">
          {selectedLabel}
        </p>
      </Section>

      <Section id={ids.export} title={dict.tabExport} tab="export" active={tab}>
        <Segmented
          label={dict.format}
          name="format"
          value={format}
          onChange={(value) => update({ format: value })}
          options={Object.entries(FORMATS).map(([value, { label }]) => ({ value, label }))}
        />
        {sizes.length > 1 && (
          <Segmented
            label={dict.size}
            name="size"
            value={String(longSide)}
            onChange={(value) => update({ longSide: value === "null" ? null : Number(value) })}
            options={sizes.map((max) => ({ value: String(max), label: max ? `${max} px` : dict.sizeOriginal }))}
          />
        )}
        {format === "jpg" && background.kind === "transparent" && <p className="text-[0.8125rem] text-muted">{dict.jpgNote}</p>}
        <div className="flex justify-between gap-3 font-mono text-[0.8125rem]" aria-live="polite">
          <span className="text-muted">
            {layers && (target ? `${target.width} × ${target.height}` : "")}
            {layers && !longSide ? ` · ${dict.sizeOriginal.toLowerCase()}` : ""}
          </span>
          <span className="text-ink">{target ? formatSize(target.blob.size, locale) : dict.estimating}</span>
        </div>
        <button ref={downloadRef} type="button" disabled={!target} onClick={onDownload} className={buttonClass("primary", "w-full")}>
          {t(dict.download, { format: FORMATS[format].label })}
        </button>
      </Section>
    </>
  );
}
