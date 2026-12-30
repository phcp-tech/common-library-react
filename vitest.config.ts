import { defineConfig } from "vitest/config";

export default defineConfig({
  // globals: Testing Library unmounts after each test only when it finds a global afterEach.
  test: { environment: "happy-dom", globals: true, setupFiles: ["./test/setup.ts"] },
});
