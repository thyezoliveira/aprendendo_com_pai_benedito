import { defineConfig } from "vite";

export default defineConfig({
  publicDir: "public",
  build: {
    outDir: "dist",
    assetsInlineLimit: 4096,
  },
  server: {
    port: 5173,
    open: false,
  },
});
