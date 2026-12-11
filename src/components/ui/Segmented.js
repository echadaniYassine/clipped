"use client";
// Segmented control (View, Format...): a radio group drawn as one track.
// Arrow keys move between options, as with native radio buttons.
export default function Segmented({ label, name, options, value, onChange, size = "md" }) {
  const pad = size === "lg" ? "py-2.5 text-[0.9375rem]" : "py-2 text-sm";
  return (
    <fieldset className="w-full">
      <legend className="sr-only">{label}</legend>
      <div className="flex w-full gap-1 rounded-xl bg-canvas p-1">
        {options.map((option) => {
          const active = option.value === value;
          const Icon = option.icon;
          return (
            <label
              key={option.value}
              className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[0.5625rem] border px-2 font-medium has-focus-visible:outline-2 has-focus-visible:outline-offset-1 has-focus-visible:outline-brand ${pad} ${
                active ? "border-line bg-raised text-ink" : "border-transparent text-muted hover:text-ink"
              }`}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={active}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />
              {Icon && <Icon aria-hidden="true" className="size-4" />}
              {option.label}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
