import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { readFileSync } from "node:fs";

const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));

// BASE_PATH is set by the GitHub Pages workflow (e.g. "/fact-or-fiction-polymath/").
// Capacitor builds use relative paths.
export default defineConfig({
  base: process.env.BASE_PATH ?? "./",
  plugins: [react(), tailwindcss()],
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  build: { target: "es2020", sourcemap: false },
  test: { environment: "node" },
});
