import { defineConfig } from "astro/config";
import { HOST } from "./src/config.ts";

export default defineConfig({
  site: HOST,
  trailingSlash: "ignore",
  // The default trims the line breaks between words and links as JSX does, which glues them together.
  compressHTML: true,
  // The Content Security Policy (public/_headers) allows no inline script.
  vite: { build: { assetsInlineLimit: 0 } },
  devToolbar: { enabled: false },
});
