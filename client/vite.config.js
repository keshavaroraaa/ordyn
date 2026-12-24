import tailwind from "@tailwindcss/vite";
import { defineConfig, loadEnv } from "vite";
export default defineConfig(({ mode }) => ({
  plugins: [tailwind()],
  esbuild: { jsx: "automatic" },
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      "/api":
        "http://localhost:" +
        (loadEnv(mode, process.cwd(), "PORT").PORT || 3000),
    },
  },
}));
