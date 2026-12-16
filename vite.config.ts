import { resolve } from "node:path";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";
import { defineConfig } from "vitest/config";

// The app ships with a made-up family. Point FAMILY_FILE at your own file to build a private copy.
const family = resolve(process.env.FAMILY_FILE ?? "src/sample/family.json");

export default defineConfig({
  base: "./",
  plugins: [react(), viteSingleFile()],
  resolve: { alias: { "@family": family } },
  build: { outDir: process.env.OUT_DIR ?? "dist", emptyOutDir: true },
});
