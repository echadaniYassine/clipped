// The Clipped mark: a small checkerboard tile with a brand border.
export default function LogoMark({ className = "size-7 rounded-lg" }) {
  return <span aria-hidden="true" className={`checker block shrink-0 border-2 border-brand ${className}`} />;
}
