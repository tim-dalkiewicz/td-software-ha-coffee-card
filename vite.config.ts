import { defineConfig } from "vitest/config";

export default defineConfig({
  build: {
    lib: {
      entry: "src/index.ts",
      formats: ["es"],
      fileName: () => "td-software-coffee-card.js",
    },
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
  test: {
    environment: "happy-dom",
    globals: true,
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      // Pure declarations and the registration entry point carry no testable logic.
      exclude: ["src/index.ts", "src/types/**", "src/**/*.styles.ts", "src/editor/form-types.ts"],
      reporter: ["text", "html", "json-summary"],
      // `npm run coverage` (and CI) fails if any metric drops below 90 %.
      thresholds: { lines: 90, statements: 90, functions: 90, branches: 90 },
    },
  },
});
