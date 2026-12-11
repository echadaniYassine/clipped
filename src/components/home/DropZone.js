"use client";
// The upload area: drop a file, paste it (Ctrl+V anywhere on the page), or
// choose one. The file goes to the Editor in memory; nothing is uploaded.
import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Upload } from "lucide-react";
import { setPendingFile } from "@/lib/pending-file";
import { IMAGE_ACCEPT, isSupportedImage } from "@/lib/image-file";

export const FILE_INPUT_ID = "image-file";

export default function DropZone({ locale, dict }) {
  const router = useRouter();
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState(false);
  const depth = useRef(0);
  const errorId = useId();

  async function open(file) {
    if (!isSupportedImage(file)) {
      setError(true);
      return;
    }
    setError(false);
    await setPendingFile(file);
    router.push(`/${locale}/editor`);
  }

  // Paste an image from the clipboard anywhere on the page.
  useEffect(() => {
    function onPaste(event) {
      const file = [...(event.clipboardData?.files ?? [])][0];
      if (file) {
        event.preventDefault();
        open(file);
      }
    }
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  });

  return (
    <div
      onDragEnter={(event) => {
        event.preventDefault();
        depth.current += 1;
        setDragging(true);
      }}
      onDragOver={(event) => event.preventDefault()}
      onDragLeave={() => {
        depth.current -= 1;
        if (depth.current <= 0) setDragging(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        depth.current = 0;
        setDragging(false);
        open(event.dataTransfer.files[0]);
      }}
    >
      <label
        htmlFor={FILE_INPUT_ID}
        className={`group flex cursor-pointer flex-col items-center gap-3 rounded-3xl border-2 border-dashed border-brand px-6 py-12 transition-colors text-center has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-brand ${
          dragging ? "bg-brand-soft" : "bg-surface hover:bg-brand-soft/40"
        }`}
      >
        <span className={`rounded-full bg-brand-soft p-3.5 text-brand transition-transform duration-300 group-hover:-translate-y-1 motion-reduce:transition-none ${dragging ? "animate-bounce motion-reduce:animate-none" : ""}`}>
          <Upload aria-hidden="true" className="size-6" />
        </span>
        <span className="text-xl leading-7 font-semibold">{dragging ? dict.home.dropActive : dict.home.dropTitle}</span>
        <span className="text-sm text-muted">{dict.home.formats}</span>
        <input
          id={FILE_INPUT_ID}
          type="file"
          accept={IMAGE_ACCEPT}
          aria-describedby={error ? errorId : undefined}
          className="sr-only"
          onChange={(event) => {
            open(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </label>
      {error && (
        <p id={errorId} role="alert" className="mt-3 text-center text-sm font-medium text-danger">
          {dict.home.unsupported}
        </p>
      )}
    </div>
  );
}
