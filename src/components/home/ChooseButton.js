"use client";
// "Choose an image" in the hero: opens the same file picker as the drop zone.
import { buttonClass } from "@/components/ui/button";
import { FILE_INPUT_ID } from "@/components/home/DropZone";

export default function ChooseButton({ children }) {
  return (
    <button type="button" className={buttonClass("primary")} onClick={() => document.getElementById(FILE_INPUT_ID)?.click()}>
      {children}
    </button>
  );
}
