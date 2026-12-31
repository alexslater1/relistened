import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  // Relative, as GitHub Pages serves the site from /relistened/ rather than /
  base: "./",
  plugins: [react()],
});
