import { defineConfig } from "vite";

// Relative URLs work at both / and /repository-name/ on GitHub Pages.
export default defineConfig({
  base: "./",
  build: { target: "es2022" },
});
