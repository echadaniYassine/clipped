"use client";
// On/off switch (role="switch"), cyan when on, as in the Figma Editor frame.
export default function Switch({ checked, onChange, labelledBy, describedBy, disabled }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-50 ${
        checked ? "border-cyan bg-cyan" : "border-line-strong bg-canvas"
      }`}
    >
      <span
        aria-hidden="true"
        className={`absolute top-0.5 size-[1.125rem] rounded-full transition-[inset-inline-start] motion-reduce:transition-none ${
          checked ? "start-[1.3125rem] bg-surface" : "start-0.5 bg-line-strong"
        }`}
      />
    </button>
  );
}
