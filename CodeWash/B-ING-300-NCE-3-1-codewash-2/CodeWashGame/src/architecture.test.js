import { describe, it, expect } from "vitest";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * Architecture contract: the game logic does not touch the outside world directly.
 * Each rule names the only files allowed to use an I/O API (the "adapters").
 * The rest of the code receives what it needs as a parameter (see docs_justif/ARCHITECTURE.md).
 */
const RULES = [
  {
    name: "randomness goes through utils/random.js",
    pattern: /Math\.random\s*\(/,
    allowed: ["utils/random.js"],
  },
  {
    name: "the storage goes through utils/storage.js",
    pattern: /\blocalStorage\b|\bsessionStorage\b/,
    allowed: ["utils/storage.js"],
  },
  {
    name: "the audio goes through utils/audio.js",
    pattern: /new\s+Audio\s*\(/,
    allowed: ["utils/audio.js"],
  },
  {
    name: "the clock goes through utils/clock.js",
    pattern: /Date\.now\s*\(|new\s+Date\s*\(/,
    allowed: ["utils/clock.js"],
  },
  {
    name: "the network goes through utils/preloader.js, utils/bugReportSender.js and utils/trivia.js",
    pattern: /\bfetch\s*\(|XMLHttpRequest/,
    allowed: [
      "utils/preloader.js",
      "utils/bugReportSender.js",
      "utils/trivia.js",
    ],
  },
  {
    name: "screen capture goes through utils/screenCapture.js",
    pattern: /getDisplayMedia|codewashDesktop/,
    allowed: ["utils/screenCapture.js"],
  },
];

const SRC = fileURLToPath(new URL(".", import.meta.url));
const listFiles = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return listFiles(path);
    return /\.(js|jsx)$/.test(name) && !/\.test\.(js|jsx)$/.test(name)
      ? [path]
      : [];
  });

// Paths are compared with the ones written in this file, with "/" also on Windows.
const fromSrc = (path) => relative(SRC, path).split(sep).join("/");

// Comments may mention these APIs, only code counts.
const stripComments = (code) =>
  code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:'"`])\/\/.*$/gm, "$1");

const files = listFiles(SRC).map((path) => ({
  file: fromSrc(path),
  code: stripComments(readFileSync(path, "utf8")),
}));

describe("architecture contract", () => {
  for (const rule of RULES) {
    it(rule.name, () => {
      const offenders = files
        .filter(
          ({ file, code }) =>
            !rule.allowed.includes(file) && rule.pattern.test(code),
        )
        .map(({ file }) => file);
      expect(offenders).toEqual([]);
    });
  }

  it("scans a realistic number of source files", () => {
    expect(files.length).toBeGreaterThan(40);
  });
});

/**
 * No dead module: every source file must be reachable from the entry point (main.jsx) by following
 * the relative imports. A file nobody imports is dead code that someone will edit by mistake (TD-15).
 */
const IMPORT =
  /(?:import|export)\s[^'"]*?from\s*['"](\.[^'"]+)['"]|import\s*\(\s*['"](\.[^'"]+)['"]\s*\)|import\s+['"](\.[^'"]+)['"]/g;
const EXTENSIONS = ["", ".js", ".jsx", "/index.js", "/index.jsx"];

const resolveImport = (fromFile, spec) =>
  EXTENSIONS.map((ext) => join(dirname(join(SRC, fromFile)), spec + ext)).find(
    (path) =>
      existsSync(path) && statSync(path).isFile() && /\.(js|jsx)$/.test(path),
  );

describe("no dead module", () => {
  it("every source file is imported, directly or not, by main.jsx", () => {
    const byFile = new Map(files.map((f) => [f.file, f.code]));
    const reached = new Set();
    const queue = ["main.jsx"];
    while (queue.length > 0) {
      const file = queue.pop();
      if (reached.has(file) || !byFile.has(file)) continue;
      reached.add(file);
      for (const match of byFile.get(file).matchAll(IMPORT)) {
        const target = resolveImport(file, match[1] || match[2] || match[3]);
        if (target) queue.push(fromSrc(target));
      }
    }
    const deadFiles = files
      .map((f) => f.file)
      .filter((file) => !reached.has(file) && !file.startsWith("test/"));
    expect(deadFiles).toEqual([]);
  });
});
