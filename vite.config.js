import { execSync } from "node:child_process";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

// GH_PAGES is set only by the GitHub Pages deploy workflow, since that's the
// one build target that isn't served from the domain root (Netlify and the
// Capacitor Android app both need base "/"). GH_PAGES_BASE overrides the
// sub-path outright — used by the separate prayers-only deploy (a different
// repo's Pages site, built from this same source) which is served from its
// own sub-path, not /KidApp/.
let buildSha = "dev";
try {
  buildSha = execSync("git rev-parse --short HEAD").toString().trim();
} catch (e) {
  // no git available (e.g. a source tarball) — keep the "dev" fallback
}

export default defineConfig({
  base: process.env.GH_PAGES_BASE || (process.env.GH_PAGES ? "/KidApp/" : "/"),
  define: {
    __BUILD_SHA__: JSON.stringify(buildSha),
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      // Registered ourselves in main.jsx via virtual:pwa-register instead of
      // the plugin's own auto-injected snippet — that bare snippet just
      // calls navigator.serviceWorker.register() with no update handling
      // at all, so a new deploy's SW would install in the background but
      // never tell an already-open tab to reload onto it (the long-running
      // "I pushed a fix but the phone still shows the old version" issue).
      injectRegister: false,
      includeAssets: ["icons/icon-192.png", "icons/icon-512.png"],
      manifest: false,
      workbox: {
        globPatterns: ["**/*.{js,css,html,png,svg,ico,woff2}"],
      },
    }),
  ],
});
