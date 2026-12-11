// Web app manifest (Next.js metadata file): served at /manifest.webmanifest.
// It lets browsers install Clipped like an app. The colours are copies of the
// canvas and brand tokens (light theme): a manifest cannot read CSS variables.
export default function manifest() {
  return {
    name: "Clipped",
    short_name: "Clipped",
    description: "Remove image backgrounds in your browser. Nothing is uploaded.",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f5f5f4",
    theme_color: "#1d4ed8",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
