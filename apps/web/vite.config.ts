import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite-plus";

const api = `http://127.0.0.1:${process.env["PORT"] ?? 4400}`;

export default defineConfig({
  plugins: [tanstackRouter({ target: "react", autoCodeSplitting: true }), react(), tailwindcss()],
  resolve: { alias: { "~": fileURLToPath(new URL("./src", import.meta.url)) } },
  server: { host: true, port: 4401, proxy: { "/api": { target: api, ws: true } } },
  build: { target: "es2023", chunkSizeWarningLimit: 900 },
});
