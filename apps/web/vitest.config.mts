import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    // Parallel MSW suites can exceed Vitest's 5s default under load; prefer file-level timeouts if a suite is still slow.
    testTimeout: 15_000,
  },
});
