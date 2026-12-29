// Static-analysis gate: a pull request must not make the code more complex or more duplicated
// than the branch it goes into.
//
// Usage (from the project folder, CodeWashGame/):
//   node scripts/quality-ratchet.mjs <project folder of the base branch>
//
// It runs the metrics of the debt register (docs_justif/metrics) on both folders and compares:
// the highest cyclomatic complexity, the number of functions above 20, and the duplication
// (8-line window). If one of them got worse, it exits with 1, which fails the CI job.
// The base folder needs its node_modules (the CI links the ones of the pull request).

import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { resolve } from "node:path";

const METRICS = resolve("../docs_justif/metrics");

const runMetric = (cwd, script, args = []) =>
  execFileSync("node", [resolve(METRICS, script), ...args], {
    cwd,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });

const measure = (cwd) => {
  const complexity = runMetric(cwd, "complexity.cjs");
  const duplication = runMetric(cwd, "duplication.cjs", ["8"]);
  return {
    "Highest complexity": Number(
      /most complex functions:\s+(\d+)/.exec(complexity)[1],
    ),
    "Functions above 20": Number(/> 20: (\d+)/.exec(complexity)[1]),
    "Duplication % (8 lines)": Number(/\(([\d.]+)%\)/.exec(duplication)[1]),
  };
};

const baseFolder = process.argv[2];
if (!baseFolder) {
  console.error(
    "usage: node scripts/quality-ratchet.mjs <project folder of the base branch>",
  );
  process.exit(2);
}

const before = measure(resolve(baseFolder));
const after = measure(process.cwd());

const rows = Object.keys(after).map((metric) => {
  const worse = after[metric] > before[metric];
  return { metric, before: before[metric], after: after[metric], worse };
});

const table = [
  "| Metric | Base | This branch | |",
  "| --- | --- | --- | --- |",
  ...rows.map(
    (r) =>
      `| ${r.metric} | ${r.before} | ${r.after} | ${r.worse ? "worse" : "ok"} |`,
  ),
].join("\n");

console.log(table);
if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(
    process.env.GITHUB_STEP_SUMMARY,
    `## Quality ratchet\n\n${table}\n`,
  );
}

const worse = rows.filter((r) => r.worse);
if (worse.length > 0) {
  console.error(
    `\nThe code got worse: ${worse.map((r) => r.metric).join(", ")}.`,
  );
  process.exit(1);
}
console.log("\nNo metric got worse.");
