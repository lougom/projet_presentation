import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";

// Version of the build, written in every bug report: package version + commit, e.g. 0.0.0+96f3e4b.
const packageVersion = JSON.parse(
  readFileSync(new URL("./package.json", import.meta.url), "utf8"),
).version;
const commit = (() => {
  try {
    return execSync("git rev-parse --short HEAD", {
      stdio: ["ignore", "pipe", "ignore"],
    })
      .toString()
      .trim();
  } catch {
    return "unknown"; // built outside a Git checkout
  }
})();

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  base: "./", // Use relative paths for Electron compatibility
  define: {
    "import.meta.env.VITE_APP_VERSION": JSON.stringify(
      `${packageVersion}+${commit}`,
    ),
  },
  test: {
    // Pure logic runs in node; hook tests ask for a DOM with `// @vitest-environment jsdom`.
    environment: "node",
    include: ["src/**/*.test.{js,jsx}"],
    coverage: {
      provider: "v8",
      // Scope: the game logic (utils, hooks, data, translation). React components are checked by
      // the build and by play-testing, see docs_justif/TESTING_STRATEGY.md.
      include: [
        "src/utils/**",
        "src/hooks/**",
        "src/constants/**",
        "src/i18n/**",
      ],
      exclude: ["src/**/*.test.{js,jsx}", "src/test/**"],
      reporter: [["text", { skipFull: false }], "html", "lcov"],
      // Gate on the code added or modified since main (`npm run test:coverage` passes
      // --coverage.changed=origin/main): below these numbers the command fails.
      thresholds: { lines: 80, statements: 80, functions: 80, branches: 70 },
    },
  },
});
