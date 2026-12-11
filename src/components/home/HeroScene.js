// The hero illustration from the Figma "Hero scene" component: a tilted photo
// editor window, mid-way through erasing the background around a person.
// Built from tokens, not an image, so it follows the theme. The scene always
// uses the dark palette (scheme-dark), as in both Figma Home frames.
// Animated: the brush sweeps across and the old background disappears behind
// it, in a 7 s loop, and the panels float. Under prefers-reduced-motion it
// stays still, half erased, as in the Figma frame.
import { Brush, Check, Eraser, Eye, Lock, Move, Search, WandSparkles } from "lucide-react";

const TOOLS = [
  { Icon: Move, key: "move" },
  { Icon: WandSparkles, key: "wand" },
  { Icon: Brush, key: "brush" },
  { Icon: Eraser, key: "eraser", active: true },
  { Icon: Search, key: "zoom" },
];

function LayerRow({ thumb, name, icon: Icon, active }) {
  return (
    <div className={`flex items-center gap-2 rounded-lg py-1.5 ps-1.5 pe-2 ${active ? "bg-brand-soft" : ""}`}>
      {thumb}
      <span className={`flex-1 text-xs font-medium ${active ? "text-ink" : "text-muted"}`}>{name}</span>
      <Icon aria-hidden="true" className="size-3.5 text-muted" />
    </div>
  );
}

export default function HeroScene({ label }) {
  return (
    <div role="img" aria-label={label} className="relative h-[32.5rem] w-[37.5rem] shrink-0 scheme-dark perspective-[1400px]">
      {/* Glows behind the window */}
      <div aria-hidden="true" className="absolute top-14 left-60 size-[27.5rem] rounded-full bg-glow-blue opacity-45 blur-[90px]" />
      <div aria-hidden="true" className="absolute top-72 left-0 size-[17.5rem] rounded-full bg-glow-coral opacity-40 blur-[90px]" />
      <div aria-hidden="true" className="absolute top-64 left-[22rem] size-[18.75rem] rounded-full bg-glow-cyan opacity-40 blur-[90px]" />

      <div className="absolute top-10 left-5 h-[27.5rem] w-[35rem] transform-3d rotate-x-14 -rotate-y-20 rotate-z-3">
        {/* Window */}
        <div className="absolute top-0 left-0 h-[25rem] w-[32.5rem] overflow-hidden rounded-[0.875rem] border border-line bg-surface shadow-[0_30px_60px_-10px] shadow-black/35">
          <div className="flex h-8 items-center gap-1.5 bg-canvas px-3">
            <span className="size-2.5 rounded-full bg-glow-coral" />
            <span className="size-2.5 rounded-full bg-glow-blue" />
            <span className="size-2.5 rounded-full bg-glow-cyan" />
            <span className="ms-2.5 text-xs font-medium text-muted">portrait-garden.jpg · Erase</span>
          </div>
          <div className="absolute top-8 bottom-0 left-0 flex w-11 flex-col gap-1.5 bg-canvas px-[0.4375rem] py-2.5">
            {TOOLS.map(({ Icon, key, active }) => (
              <span key={key} className={`rounded-lg p-1.5 ${active ? "bg-brand text-brand-ink" : "text-muted"}`}>
                <Icon aria-hidden="true" className="size-[1.125rem]" />
              </span>
            ))}
          </div>
          {/* Canvas: checkerboard where the background is already erased */}
          <div className="checker absolute top-8 right-0 bottom-0 left-11 overflow-hidden">
            {/* The original background, erased from the left as the brush passes */}
            <div className="absolute inset-0 animate-erase bg-glow-cyan motion-reduce:animate-none motion-reduce:[clip-path:inset(0_0_0_55%)]">
              <div className="absolute -top-16 left-[60%] size-40 rounded-full bg-glow-blue/70" />
              <div className="absolute -bottom-10 -left-10 h-32 w-72 rounded-[50%] bg-glow-blue/50" />
              <div className="absolute right-6 bottom-8 h-24 w-40 rounded-[50%] bg-glow-blue/40" />
            </div>
            {/* The person (placeholder subject) */}
            <div className="absolute top-[2.8rem] left-[7.2rem] h-[20.2rem] w-[16.6rem]">
              <div className="absolute top-0 left-[4.4rem] h-[8.5rem] w-[7.8rem] rounded-[50%] bg-canvas" />
              <div className="absolute top-[1.6rem] left-[5.1rem] h-[8.3rem] w-[6.5rem] rounded-[50%] bg-line-strong" />
              <div className="absolute top-[9.5rem] left-0 h-[13rem] w-[16.6rem] rounded-t-[50%] bg-glow-coral" />
            </div>
            {/* Brush cursor and size tip, moving with the erase */}
            <div className="absolute top-[58%] left-[55%] size-0 animate-brush motion-reduce:animate-none">
              <div className="absolute -top-8 -left-8 size-16 rounded-full border-[3px] border-glow-coral shadow-[0_0_24px] shadow-glow-coral/60" />
              <div className="absolute top-9 left-6 flex items-center gap-1.5 rounded-md bg-raised px-2 py-1">
                <Eraser aria-hidden="true" className="size-3 text-ink" />
                <span className="font-mono text-[0.6875rem] text-ink">64 px</span>
              </div>
            </div>
          </div>
        </div>

        {/* Layers panel, lifted towards the viewer */}
        <div className="absolute top-[9.4rem] left-[26.25rem] w-44 translate-z-20 transform-3d">
        <div className="flex animate-float flex-col gap-2 rounded-xl border border-line bg-raised p-3 shadow-[0_30px_60px_-10px] shadow-black/35 motion-reduce:animate-none">
          <span className="text-[0.625rem] font-semibold text-muted">LAYERS</span>
          <LayerRow active name="Subject" icon={Eye} thumb={<span className="checker size-[1.625rem] rounded-[0.3125rem] border border-line" />} />
          <LayerRow
            name="Mask"
            icon={Eye}
            thumb={
              <span className="relative size-[1.625rem] overflow-hidden rounded-[0.3125rem] bg-surface">
                <span className="absolute top-1 left-[0.4rem] h-3 w-3 rounded-full bg-ink" />
                <span className="absolute top-3.5 left-[0.2rem] h-4 w-5 rounded-t-full bg-ink" />
              </span>
            }
          />
          <LayerRow name="Background" icon={Lock} thumb={<span className="size-[1.625rem] rounded-[0.3125rem] border border-line bg-glow-cyan" />} />
        </div>

        </div>

        {/* "Edge refine on" chip, lifted further */}
        <div className="absolute top-[20.6rem] -left-10 flex translate-z-[7.5rem] items-center gap-2 rounded-xl border border-line bg-raised py-2.5 ps-3 pe-3.5 shadow-[0_30px_60px_-10px] shadow-black/35">
          <span className="rounded-full bg-cyan p-[3px] text-surface">
            <Check aria-hidden="true" className="size-2.5" strokeWidth={3} />
          </span>
          <span className="text-xs font-medium text-ink">Edge refine on</span>
        </div>
      </div>
    </div>
  );
}
