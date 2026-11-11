import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  esbuild: { jsx: "automatic" }, // component tests render with react-dom/server
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } }, // the "@/..." imports of the app
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
    exclude: ["**/node_modules/**", ".next/**", "dist/**", "build/**", "out/**", "coverage/**"],
  },
});
