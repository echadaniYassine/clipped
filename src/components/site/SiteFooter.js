// Footer from the Figma Home frame. Credits the model as its license asks.
export default function SiteFooter({ dict }) {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto flex w-full max-w-[90rem] flex-wrap items-center justify-between gap-3 px-5 py-7 text-sm text-muted sm:px-10 xl:px-20">
        <p>{dict.footer.credit}</p>
      </div>
    </footer>
  );
}
