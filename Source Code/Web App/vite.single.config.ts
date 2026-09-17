import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

/**
 * `npm run build:single` → dist-single/index.html: one HTML file with all JS/CSS inlined.
 * The database, model and ORT runtime are still fetched from `db/`, `models/` and `ort/` next to
 * the file (copy the public folders alongside it), because a 30 MB base64 model inside HTML is not
 * something browsers handle gracefully. Camera works on desktop/Android Chrome from file://.
 */
export default defineConfig({
  base: "./",
  plugins: [react(), viteSingleFile({ removeViteModuleLoader: true })],
  worker: { format: "es" },
  optimizeDeps: { exclude: ["@huggingface/transformers"] },
  build: {
    target: "es2022",
    outDir: "dist-single",
    cssCodeSplit: false,
    chunkSizeWarningLimit: 100_000,
  },
});
