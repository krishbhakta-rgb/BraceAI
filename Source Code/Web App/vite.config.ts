import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

/**
 * BASE_PATH lets GitHub Pages serve from /<repo>/ (set by the deploy workflow); local dev uses "/".
 */
export default defineConfig({
  base: process.env["BASE_PATH"] ?? "/",
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      // The model, ORT and database are big; precaching them makes the app work offline after one visit.
      includeAssets: ["db/*.json", "db/*.bin", "models/**/*"],
      manifest: {
        name: "BraceAI",
        short_name: "BraceAI",
        description: "Scan food. See whether it is safe to eat with braces.",
        theme_color: "#F7F7F5",
        background_color: "#F7F7F5",
        display: "standalone",
        orientation: "portrait",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "any maskable" },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,ico,woff2,json,bin,wasm,mjs,onnx}"],
        maximumFileSizeToCacheInBytes: 64 * 1024 * 1024,
        navigateFallback: "index.html",
      },
    }),
  ],
  worker: { format: "es" },
  optimizeDeps: { exclude: ["@huggingface/transformers"] },
  build: {
    target: "es2022",
    chunkSizeWarningLimit: 2000,
  },
  server: { host: true, port: 5173 },
});
