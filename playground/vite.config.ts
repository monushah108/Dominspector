import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "path";

export default defineConfig({
  root: resolve(__dirname),
  plugins: [react()],
  resolve: {
    alias: {
      "react-ai-dom-inspector": resolve(__dirname, "../src/index.ts")
    }
  },
  server: {
    port: 5173,
    open: false
  }
});
