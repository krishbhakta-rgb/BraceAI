import basicSsl from "@vitejs/plugin-basic-ssl";
import { defineConfig, mergeConfig } from "vite";
import base from "./vite.config.js";

/** `npm run dev:https` — self-signed HTTPS so a phone on the same Wi-Fi can open the camera. */
export default mergeConfig(
  base,
  defineConfig({
    plugins: [basicSsl()],
    server: { https: {}, host: true, port: 5173 },
  }),
);
